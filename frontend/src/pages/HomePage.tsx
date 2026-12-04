import { ArrowRightOutlined, AudioOutlined } from '@ant-design/icons'
import { Card, Col, Flex, Row, Space, Tag, Typography } from 'antd'
import HealthStatusCard from '../components/HealthStatusCard'

const { Title, Paragraph, Text } = Typography

const planned = [
  '注册与登录',
  '随机术语训练',
  '15 分钟准备 / 3 分钟演讲',
  '浏览器录音',
  'AI 演讲分析',
  '沟通技巧学习',
  'AI 情景模拟',
  '成长报告与会员订阅',
]

export default function HomePage() {
  return (
    <main style={{ maxWidth: 1080, margin: '0 auto', padding: '56px 24px 40px' }}>
      <Flex vertical align="center" gap={8} style={{ textAlign: 'center' }}>
        <Tag bordered={false} style={{ borderRadius: 999, paddingInline: 12 }}>
          项目骨架 · 空业务版
        </Tag>
        <Title style={{ margin: '8px 0 0', fontSize: 56, letterSpacing: '-0.04em' }}>
          SpeakUp
        </Title>
        <Title level={4} type="secondary" style={{ margin: 0, fontWeight: 400 }}>
          AI 演讲与沟通能力训练平台
        </Title>
        <Paragraph type="secondary" style={{ maxWidth: 620, marginTop: 8 }}>
          从随机专业术语出发，15 分钟准备、3 分钟开讲，用录音和 AI 反馈把“敢说、会说”练成习惯。
          当前版本只包含前后端骨架与健康检查，不包含业务功能。
        </Paragraph>
      </Flex>

      <Row gutter={[20, 20]} style={{ marginTop: 40 }}>
        <Col xs={24} md={15}>
          <HealthStatusCard />
        </Col>

        <Col xs={24} md={9}>
          <Card
            bordered={false}
            title={
              <Space size={8}>
                <AudioOutlined />
                下一阶段规划
              </Space>
            }
            style={{ height: '100%', borderRadius: 18 }}
          >
            <Flex vertical gap={10}>
              {planned.map((item) => (
                <Flex key={item} align="center" justify="space-between" gap={8}>
                  <Text style={{ fontSize: 13 }}>{item}</Text>
                  <Tag bordered={false} style={{ marginInlineEnd: 0 }}>
                    规划中
                  </Tag>
                </Flex>
              ))}
            </Flex>
            <Flex align="center" gap={6} style={{ marginTop: 18, color: 'rgba(17, 24, 39, 0.4)' }}>
              <Text type="secondary" style={{ fontSize: 12 }}>
                本阶段不实现业务逻辑
              </Text>
              <ArrowRightOutlined style={{ fontSize: 11 }} />
            </Flex>
          </Card>
        </Col>
      </Row>
    </main>
  )
}