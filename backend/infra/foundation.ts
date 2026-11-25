import { Aws, Duration, Fn, RemovalPolicy } from 'aws-cdk-lib';
import * as ec2 from 'aws-cdk-lib/aws-ec2';
import * as iam from 'aws-cdk-lib/aws-iam';
import * as scheduler from 'aws-cdk-lib/aws-scheduler';
import * as kms from 'aws-cdk-lib/aws-kms';
import * as rds from 'aws-cdk-lib/aws-rds';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as sqs from 'aws-cdk-lib/aws-sqs';
import { Construct } from 'constructs';
import type { StageConfig } from './config';

/** Network, encryption, storage, queueing and the PostgreSQL instance. */
export class FoundationResources {
  readonly vpc: ec2.Vpc;
  readonly appSubnets: ec2.SubnetSelection;
  readonly appSg: ec2.SecurityGroup;
  readonly dataKey: kms.Key;
  readonly documents: s3.Bucket;
  readonly trailLogs: s3.Bucket;
  readonly queue: sqs.Queue;
  readonly dlq: sqs.Queue;
  readonly database: rds.DatabaseInstance;
  readonly databaseUrl: string;

  constructor(scope: Construct, stage: string, cfg: StageConfig) {
    const prod = stage === 'prod';
    const demo = stage === 'demo';
    const keep = prod ? RemovalPolicy.RETAIN : RemovalPolicy.DESTROY;

    this.vpc = new ec2.Vpc(scope, 'Vpc', {
      maxAzs: 2,
      // Demo uses a scheduled NAT instance so outbound networking is only billed
      // during the agreed demo window. Production retains managed NAT Gateways.
      natGateways: prod ? 2 : demo ? 0 : 1,
      subnetConfiguration: [
        { name: 'public', subnetType: ec2.SubnetType.PUBLIC, cidrMask: 24 },
        { name: 'app', subnetType: ec2.SubnetType.PRIVATE_WITH_EGRESS, cidrMask: 24 },
        { name: 'db', subnetType: ec2.SubnetType.PRIVATE_ISOLATED, cidrMask: 24 },
      ],
    });
    this.appSubnets = { subnetType: ec2.SubnetType.PRIVATE_WITH_EGRESS };
    const dbSubnets: ec2.SubnetSelection = { subnetType: ec2.SubnetType.PRIVATE_ISOLATED };

    this.appSg = new ec2.SecurityGroup(scope, 'AppSg', { vpc: this.vpc, description: 'CLAQ Lambda functions' });

    if (demo) {
      const appSubnetList = this.vpc.selectSubnets(this.appSubnets).subnets;
      const natSg = new ec2.SecurityGroup(scope, 'DemoNatSg', {
        vpc: this.vpc,
        description: 'Scheduled demo NAT instance; accepts forwarded traffic only from app subnets',
        allowAllOutbound: true,
      });
      for (const subnet of appSubnetList) {
        natSg.addIngressRule(ec2.Peer.ipv4(subnet.ipv4CidrBlock), ec2.Port.allTraffic(), 'Forwarding from CLAQ app subnet');
      }

      const natUserData = ec2.UserData.forLinux();
      natUserData.addCommands(
        'dnf install -y iptables',
        "cat > /etc/sysctl.d/99-claq-nat.conf <<'EOF'",
        'net.ipv4.ip_forward = 1',
        'EOF',
        "cat > /usr/local/sbin/claq-nat-init <<'EOF'",
        '#!/bin/bash',
        'set -e',
        'sysctl -w net.ipv4.ip_forward=1',
        'iptables -t nat -C POSTROUTING -o ens5 -j MASQUERADE 2>/dev/null || iptables -t nat -A POSTROUTING -o ens5 -j MASQUERADE',
        'iptables -C FORWARD -m conntrack --ctstate RELATED,ESTABLISHED -j ACCEPT 2>/dev/null || iptables -A FORWARD -m conntrack --ctstate RELATED,ESTABLISHED -j ACCEPT',
        'iptables -C FORWARD -i ens5 -j ACCEPT 2>/dev/null || iptables -A FORWARD -i ens5 -j ACCEPT',
        'EOF',
        'chmod 0755 /usr/local/sbin/claq-nat-init',
        "cat > /etc/systemd/system/claq-nat.service <<'EOF'",
        '[Unit]',
        'Description=CLAQ demo NAT forwarding',
        'After=network-online.target',
        'Wants=network-online.target',
        '[Service]',
        'Type=oneshot',
        'ExecStart=/usr/local/sbin/claq-nat-init',
        'RemainAfterExit=yes',
        '[Install]',
        'WantedBy=multi-user.target',
        'EOF',
        'systemctl daemon-reload',
        'systemctl enable --now claq-nat.service',
      );

      const natInstance = new ec2.Instance(scope, 'DemoNatInstance', {
        vpc: this.vpc,
        vpcSubnets: {
          subnetType: ec2.SubnetType.PUBLIC,
          availabilityZones: [this.vpc.publicSubnets[0].availabilityZone],
        },
        instanceType: ec2.InstanceType.of(ec2.InstanceClass.T4G, ec2.InstanceSize.MICRO),
        machineImage: ec2.MachineImage.latestAmazonLinux2023({ cpuType: ec2.AmazonLinuxCpuType.ARM_64 }),
        securityGroup: natSg,
        associatePublicIpAddress: true,
        sourceDestCheck: false,
        userData: natUserData,
        instanceName: 'claq-demo-nat-instance',
        requireImdsv2: true,
      });
      // Preserve the deployed instance's AZ expression. A synthesized literal AZ
      // makes CloudFormation replace the running demo NAT instance on every deploy.
      (natInstance.node.defaultChild as ec2.CfnInstance | undefined)?.addOverride(
        'Properties.AvailabilityZone',
        Fn.select(0, Fn.getAzs()),
      );

      // Reuse CDK's existing route logical IDs so CloudFormation updates each
      // default route in place from the NAT Gateway to this instance.
      appSubnetList.forEach((subnet, index) => {
        new ec2.CfnRoute(subnet, 'DefaultRoute', {
          destinationCidrBlock: '0.0.0.0/0',
          routeTableId: subnet.routeTable.routeTableId,
          instanceId: natInstance.instanceId,
        });
        // The VPC construct creates these same IDs for managed NAT routes.
        // The child path above produces them automatically; keep the order explicit.
        if (index > 1) throw new Error('CLAQ demo expects exactly two app subnets');
      });

      const scheduleRole = new iam.Role(scope, 'DemoNatScheduleRole', {
        assumedBy: new iam.ServicePrincipal('scheduler.amazonaws.com'),
        description: 'Allows EventBridge Scheduler to start and stop the demo NAT instance',
      });
      scheduleRole.addToPolicy(new iam.PolicyStatement({
        actions: ['ec2:StartInstances', 'ec2:StopInstances'],
        resources: [`arn:${Aws.PARTITION}:ec2:${Aws.REGION}:${Aws.ACCOUNT_ID}:instance/${natInstance.instanceId}`],
      }));

      const scheduleNat = (id: string, name: string, hour: string, action: 'startInstances' | 'stopInstances') =>
        new scheduler.CfnSchedule(scope, id, {
          name,
          description: `Turn the demo NAT instance ${action === 'startInstances' ? 'on at 09:00' : 'off at 13:00'} India time`,
          scheduleExpression: `cron(0 ${hour} * * ? *)`,
          scheduleExpressionTimezone: 'Asia/Kolkata',
          flexibleTimeWindow: { mode: 'OFF' },
          state: 'ENABLED',
          target: {
            arn: `arn:${Aws.PARTITION}:scheduler:::aws-sdk:ec2:${action}`,
            roleArn: scheduleRole.roleArn,
            input: Fn.sub('{"InstanceIds":["${InstanceId}"]}', { InstanceId: natInstance.instanceId }),
            retryPolicy: { maximumEventAgeInSeconds: 300, maximumRetryAttempts: 1 },
          },
        });

      scheduleNat('DemoNatStartSchedule', 'claq-demo-nat-start', '9', 'startInstances');
      scheduleNat('DemoNatStopSchedule', 'claq-demo-nat-stop', '13', 'stopInstances');
    }

    const dbSg = new ec2.SecurityGroup(scope, 'DbSg', { vpc: this.vpc, description: 'CLAQ PostgreSQL', allowAllOutbound: false });
    dbSg.addIngressRule(this.appSg, ec2.Port.tcp(5432), 'Lambda to PostgreSQL');

    this.dataKey = new kms.Key(scope, 'DataKey', {
      enableKeyRotation: true,
      alias: `claq-${stage}-data`,
      removalPolicy: keep,
    });

    this.documents = new s3.Bucket(scope, 'Documents', {
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      encryption: s3.BucketEncryption.S3_MANAGED,
      versioned: true,
      enforceSSL: true,
      removalPolicy: keep,
      autoDeleteObjects: !prod,
    });

    this.trailLogs = new s3.Bucket(scope, 'TrailLogs', {
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      encryption: s3.BucketEncryption.S3_MANAGED,
      versioned: true,
      enforceSSL: true,
      removalPolicy: keep,
      autoDeleteObjects: !prod,
      lifecycleRules: [{ expiration: Duration.days(prod ? 365 : 30) }],
    });

    this.dlq = new sqs.Queue(scope, 'NotificationsDlq', { encryption: sqs.QueueEncryption.SQS_MANAGED, retentionPeriod: Duration.days(14) });
    this.queue = new sqs.Queue(scope, 'Notifications', { visibilityTimeout: Duration.seconds(70), encryption: sqs.QueueEncryption.SQS_MANAGED, deadLetterQueue: { queue: this.dlq, maxReceiveCount: 3 } });

    this.database = new rds.DatabaseInstance(scope, 'Database', {
      engine: rds.DatabaseInstanceEngine.postgres({ version: rds.PostgresEngineVersion.VER_16 }),
      instanceType: ec2.InstanceType.of(ec2.InstanceClass.T4G, prod ? ec2.InstanceSize.LARGE : ec2.InstanceSize.MICRO),
      vpc: this.vpc,
      vpcSubnets: dbSubnets,
      securityGroups: [dbSg],
      credentials: rds.Credentials.fromGeneratedSecret('claq_admin'),
      databaseName: 'claq',
      storageEncrypted: true,
      storageEncryptionKey: this.dataKey,
      multiAz: cfg.dbMultiAz,
      deletionProtection: cfg.deletionProtection,
      backupRetention: Duration.days(cfg.backupDays),
      publiclyAccessible: false,
      autoMinorVersionUpgrade: true,
      removalPolicy: keep,
    });

    // Secret values are resolved by CloudFormation at deploy time and never appear in the template.
    const secret = this.database.secret as import('aws-cdk-lib/aws-secretsmanager').ISecret;
    const usesRecoveredDemoDatabase = demo && !!cfg.databaseHostOverride;
    const databaseHost = usesRecoveredDemoDatabase ? cfg.databaseHostOverride! : this.database.instanceEndpoint.hostname;
    const databasePort = usesRecoveredDemoDatabase ? 5432 : this.database.instanceEndpoint.port;
    this.databaseUrl = `postgresql://claq_admin:{{resolve:secretsmanager:${secret.secretArn}:SecretString:password}}@${databaseHost}:${databasePort}/claq?schema=public&sslmode=require&connection_limit=1`;
  }
}
