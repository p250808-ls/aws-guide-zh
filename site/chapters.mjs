// 章節目錄（資料）：順序、分組、圖示。畫面程式在 build.mjs / assets。
export const groups = [
  {
    id: 'start', title: '第一站：認識 AWS', desc: 'AWS 是什麼、怎麼開始、怎麼操作',
    chapters: [
      ['intro', '關於這份指南', '🧭'],
      ['general', 'AWS 總覽', '🗺️'],
      ['learning', '學習與認證', '🎓'],
      ['managing-aws', '管理 AWS 的工具', '🧰'],
      ['managing-servers', '管理伺服器與應用', '🖥️'],
      ['billing', '帳單與成本（必讀）', '💰'],
    ],
  },
  {
    id: 'core', title: '第二站：核心三本柱', desc: '權限、儲存、運算——幾乎每個系統都會用到',
    chapters: [
      ['security-iam', 'IAM 安全與權限', '🔐'],
      ['s3', 'S3 物件儲存', '🪣'],
      ['ec2', 'EC2 虛擬機器', '💻'],
      ['ebs', 'EBS 區塊儲存', '💽'],
      ['ami', 'AMI 機器映像檔', '📀'],
      ['cloudwatch', 'CloudWatch 監控', '📈'],
    ],
  },
  {
    id: 'network', title: '第三站：網路與流量', desc: '讓使用者連得到、連得快、連得安全',
    chapters: [
      ['vpc', 'VPC 網路與安全群組', '🕸️'],
      ['load-balancers', '負載平衡器', '⚖️'],
      ['auto-scaling', 'Auto Scaling 自動擴展', '📶'],
      ['elastic-ip', 'Elastic IP', '📍'],
      ['route53', 'Route 53 網域名稱', '🧾'],
      ['cloudfront', 'CloudFront 內容傳遞', '🚀'],
      ['directconnect', 'Direct Connect 專線', '🔌'],
      ['high-availability', '高可用性設計', '🛡️'],
    ],
  },
  {
    id: 'data', title: '第四站：資料庫與儲存', desc: '資料放哪裡、怎麼查、怎麼備份',
    chapters: [
      ['rds', 'RDS 關聯式資料庫', '🗄️'],
      ['dynamodb', 'DynamoDB', '⚡'],
      ['elasticache', 'ElastiCache 快取', '🧠'],
      ['efs', 'EFS 共享檔案系統', '📁'],
      ['glacier', 'Glacier 封存', '🧊'],
    ],
  },
  {
    id: 'apps', title: '第五站：容器與無伺服器', desc: '不用自己顧機器也能跑程式',
    chapters: [
      ['lambda', 'Lambda 無伺服器函式', 'λ'],
      ['api-gateway', 'API Gateway', '🚪'],
      ['step-functions', 'Step Functions 流程', '🔀'],
      ['ecs', 'ECS 容器服務', '📦'],
      ['eks', 'EKS (Kubernetes)', '☸️'],
      ['fargate', 'Fargate', '🛸'],
      ['elastic-beanstalk', 'Elastic Beanstalk', '🌱'],
      ['batch', 'Batch 批次運算', '🧮'],
    ],
  },
  {
    id: 'integration', title: '第六站：訊息、分析與其他服務', desc: '系統之間怎麼溝通、資料怎麼分析',
    chapters: [
      ['sqs', 'SQS 訊息佇列', '📬'],
      ['sns', 'SNS 通知推播', '📣'],
      ['ses', 'SES 寄信服務', '✉️'],
      ['kinesis', 'Kinesis 串流資料', '🌊'],
      ['redshift', 'Redshift 資料倉儲', '🏭'],
      ['emr', 'EMR 大數據', '🐘'],
      ['quicksight', 'QuickSight 報表', '📊'],
      ['iot', 'IoT 物聯網', '📡'],
      ['device-farm', 'Device Farm 手機測試', '📱'],
      ['mobile-hub', 'Mobile Hub（已淘汰）', '🪦'],
    ],
  },
  {
    id: 'ops', title: '第七站：自動化與安全進階', desc: '把基礎設施寫成程式、加密與防護',
    chapters: [
      ['cloudformation', 'CloudFormation 基礎設施即程式碼', '🏗️'],
      ['opsworks', 'OpsWorks（已停止）', '🪦'],
      ['kms', 'KMS 金鑰管理', '🔑'],
      ['certificate-manager', 'Certificate Manager 憑證', '📜'],
      ['waf', 'WAF 網頁防火牆', '🧱'],
      ['further-reading', '延伸閱讀與授權', '📚'],
    ],
  },
];

export const chapters = groups.flatMap(g =>
  g.chapters.map(([slug, title, icon]) => ({ slug, title, icon, group: g.id, groupTitle: g.title })));
