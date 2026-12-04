import { AudioOutlined } from '@ant-design/icons'
import { Layout, Space, Tag, Typography } from 'antd'
import { Link, Outlet } from 'react-router-dom'

const { Header, Content, Footer } = Layout

export default function MainLayout() {
  return (
    <Layout style={{ minHeight: '100vh', background: '#f6f5f2' }}>
      <Header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 10,
          height: 64,
          display: 'flex',
          alignItems: 'center',
          background: 'rgba(255, 255, 255, 0.78)',
          backdropFilter: 'blur(14px)',
          borderBottom: '1px solid rgba(17, 24, 39, 0.08)',
          paddingInline: 24,
        }}
      >
        <div
          style={{
            width: '100%',
            maxWidth: 1080,
            margin: '0 auto',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span
              style={{
                width: 30,
                height: 30,
                borderRadius: 10,
                background: '#111827',
                color: '#fff',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <AudioOutlined />
            </span>
            <Typography.Text strong style={{ fontSize: 16 }}>
              SpeakUp
            </Typography.Text>
            <Tag bordered={false} color="default" style={{ marginInlineStart: 4 }}>
              框架 v0.1
            </Tag>
          </Link>

          <Space size={20}>
            <Link to="/" style={{ color: 'rgba(17, 24, 39, 0.72)' }}>
              首页
            </Link>
          </Space>
        </div>
      </Header>

      <Content>
        <Outlet />
      </Content>

      <Footer style={{ textAlign: 'center', background: 'transparent', color: 'rgba(17, 24, 39, 0.45)' }}>
        © 2026 SpeakUp · AI 演讲与沟通训练平台
      </Footer>
    </Layout>
  )
}