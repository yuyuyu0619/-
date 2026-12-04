import { CloudServerOutlined, ReloadOutlined } from '@ant-design/icons'
import { Alert, Button, Card, Flex, Space, Spin, Typography } from 'antd'
import { useHealth } from '../hooks/useHealth'

const { Text: AntText } = Typography

export default function HealthStatusCard() {
  const { data, loading, error, refresh } = useHealth()

  return (
    <Card
      bordered={false}
      style={{ boxShadow: '0 12px 40px rgba(17, 24, 39, 0.06)', borderRadius: 18 }}
    >
      <Flex align="center" justify="space-between" gap={12} wrap>
        <Space size={10}>
          <CloudServerOutlined style={{ fontSize: 18 }} />
          <AntText strong style={{ fontSize: 16 }}>
            后端连接状态
          </AntText>
        </Space>
        <Button size="small" icon={<ReloadOutlined />} loading={loading} onClick={refresh}>
          重新检测
        </Button>
      </Flex>

      <div style={{ marginTop: 20, minHeight: 92 }}>
        {loading ? (
          <Flex align="center" gap={12} style={{ paddingBlock: 18 }}>
            <Spin />
            <AntText type="secondary">正在请求后端…</AntText>
          </Flex>
        ) : error ? (
          <Alert
            type="error"
            showIcon
            message="连接失败"
            description={error}
            style={{ borderRadius: 12 }}
          />
        ) : (
          <Alert
            type="success"
            showIcon
            message="连接成功"
            description={
              <span>
                {data?.message ?? 'SpeakUp backend is running'} · status:{' '}
                <AntText code>{data?.data.status ?? 'unknown'}</AntText>
              </span>
            }
            style={{ borderRadius: 12 }}
          />
        )}
      </div>

      <Flex
        justify="space-between"
        align="center"
        gap={12}
        wrap
        style={{ marginTop: 18, color: 'rgba(17, 24, 39, 0.45)' }}
      >
        <AntText type="secondary" style={{ fontSize: 12 }}>
          GET /api/v1/health
        </AntText>
        <AntText type="secondary" style={{ fontSize: 12 }}>
          FastAPI · SQLAlchemy 2.x · MySQL 8
        </AntText>
      </Flex>
    </Card>
  )
}