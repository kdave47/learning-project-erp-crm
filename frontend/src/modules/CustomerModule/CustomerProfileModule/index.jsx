import { Row, Col, Card, Tabs, Tag, Button, Typography, Space, Divider } from 'antd';
import {
  ArrowLeftOutlined,
  PlusOutlined,
  MailOutlined,
  PhoneOutlined,
  HomeOutlined,
  GlobalOutlined,
  CalendarOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';

import CustomerSummaryCards from './components/CustomerSummaryCards';
import CustomerInvoicesTable from './components/CustomerInvoicesTable';
import CustomerPaymentsTable from './components/CustomerPaymentsTable';
import CustomerStatementLedger from './components/CustomerStatementLedger';

import { countryList } from '@/utils/countryList';
import useDate from '@/settings/useDate';
import useLanguage from '@/locale/useLanguage';

const { Title, Text } = Typography;

export default function CustomerProfileModule({ client }) {
  const navigate = useNavigate();
  const { dateFormat } = useDate();
  const translate = useLanguage();

  const selectedCountry = countryList.find((c) => c.value === client?.country);
  const countryName = selectedCountry?.label || client?.country || '—';
  const countryIcon = selectedCountry?.icon || '';

  const tabItems = [
    {
      key: 'invoices',
      label: `${translate('Invoices') || 'Invoices'} (${client?.invoices?.length || 0})`,
      children: <CustomerInvoicesTable invoices={client?.invoices || []} />,
    },
    {
      key: 'payments',
      label: `${translate('Payments') || 'Payments'} (${client?.payments?.length || 0})`,
      children: <CustomerPaymentsTable payments={client?.payments || []} />,
    },
    {
      key: 'statement',
      label: translate('Statement of Account') || 'Statement of Account',
      children: (
        <CustomerStatementLedger
          invoices={client?.invoices || []}
          payments={client?.payments || []}
          client={client}
        />
      ),
    },
  ];

  return (
    <div style={{ padding: '0 8px' }}>
      {/* Header bar */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 16,
          marginBottom: 24,
        }}
      >
        <Space direction="horizontal" size="middle" align="center">
          <Button
            icon={<ArrowLeftOutlined />}
            onClick={() => navigate('/customer')}
          >
            {translate('Customers') || 'Customers'}
          </Button>
          <div>
            <Title level={3} style={{ margin: 0 }}>
              {client?.name}
              <Tag
                color={client?.enabled ? 'green' : 'default'}
                style={{ marginLeft: 12, verticalAlign: 'middle', textTransform: 'uppercase' }}
              >
                {client?.enabled ? translate('Active') || 'Active' : translate('Disabled') || 'Disabled'}
              </Tag>
            </Title>
          </div>
        </Space>

        <Space orientation="horizontal" size="small">
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => navigate(`/invoice/create`)}
          >
            {translate('New Invoice') || 'New Invoice'}
          </Button>
        </Space>
      </div>

      {/* KPI Summary Cards */}
      <CustomerSummaryCards summary={client?.financialSummary} />

      {/* Main Content Layout */}
      <Row gutter={[24, 24]}>
        {/* Left Dossier Card */}
        <Col xs={24} lg={8}>
          <Card
            title={translate('Customer Details') || 'Customer Details'}
            className="shadow"
            style={{ borderRadius: 8 }}
          >
            <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
              <div>
                <Text type="secondary" style={{ fontSize: 12 }}>
                  <MailOutlined style={{ marginRight: 6 }} />
                  {translate('Email') || 'Email'}
                </Text>
                <div>
                  {client?.email ? (
                    <a href={`mailto:${client.email}`}>{client.email}</a>
                  ) : (
                    <Text type="secondary">—</Text>
                  )}
                </div>
              </div>

              <Divider style={{ margin: '8px 0' }} />

              <div>
                <Text type="secondary" style={{ fontSize: 12 }}>
                  <PhoneOutlined style={{ marginRight: 6 }} />
                  {translate('Phone') || 'Phone'}
                </Text>
                <div>
                  {client?.phone ? (
                    <a href={`tel:${client.phone}`}>{client.phone}</a>
                  ) : (
                    <Text type="secondary">—</Text>
                  )}
                </div>
              </div>

              <Divider style={{ margin: '8px 0' }} />

              <div>
                <Text type="secondary" style={{ fontSize: 12 }}>
                  <GlobalOutlined style={{ marginRight: 6 }} />
                  {translate('Country') || 'Country'}
                </Text>
                <div>
                  <Tag>
                    {countryIcon && `${countryIcon} `}
                    {countryName}
                  </Tag>
                </div>
              </div>

              <Divider style={{ margin: '8px 0' }} />

              <div>
                <Text type="secondary" style={{ fontSize: 12 }}>
                  <HomeOutlined style={{ marginRight: 6 }} />
                  {translate('Address') || 'Address'}
                </Text>
                <div>
                  <Text>{client?.address || '—'}</Text>
                </div>
              </div>

              <Divider style={{ margin: '8px 0' }} />

              <div>
                <Text type="secondary" style={{ fontSize: 12 }}>
                  <CalendarOutlined style={{ marginRight: 6 }} />
                  {translate('Customer Since') || 'Customer Since'}
                </Text>
                <div>
                  <Text>
                    {client?.created ? dayjs(client.created).format(dateFormat) : '—'}
                  </Text>
                </div>
              </div>
            </Space>
          </Card>
        </Col>

        {/* Right Tabbed History */}
        <Col xs={24} lg={16}>
          <Card className="shadow" style={{ borderRadius: 8 }}>
            <Tabs defaultActiveKey="invoices" items={tabItems} />
          </Card>
        </Col>
      </Row>
    </div>
  );
}
