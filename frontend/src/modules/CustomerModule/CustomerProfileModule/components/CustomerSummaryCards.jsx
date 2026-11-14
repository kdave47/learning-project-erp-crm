import { Row, Col, Card, Statistic } from 'antd';
import {
  FileTextOutlined,
  CheckCircleOutlined,
  DollarOutlined,
  AlertOutlined,
} from '@ant-design/icons';
import useMoney from '@/settings/useMoney';
import useLanguage from '@/locale/useLanguage';

export default function CustomerSummaryCards({ summary }) {
  const { moneyFormatter } = useMoney();
  const translate = useLanguage();

  const totalBilled = summary?.totalBilled || 0;
  const totalPaid = summary?.totalPaid || 0;
  const totalOutstanding = summary?.totalOutstanding || 0;
  const totalOverdue = summary?.totalOverdue || 0;
  const overdueCount = summary?.overdueCount || 0;

  return (
    <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
      <Col xs={24} sm={12} md={6}>
        <Card bordered={false} className="shadow" style={{ borderRadius: 8 }}>
          <Statistic
            title={translate('Total Invoiced') || 'Total Invoiced'}
            value={moneyFormatter({ amount: totalBilled })}
            prefix={<FileTextOutlined style={{ color: '#1890ff', marginRight: 8 }} />}
            valueStyle={{ fontSize: 20, fontWeight: 600 }}
          />
        </Card>
      </Col>

      <Col xs={24} sm={12} md={6}>
        <Card bordered={false} className="shadow" style={{ borderRadius: 8 }}>
          <Statistic
            title={translate('Total Paid') || 'Total Paid'}
            value={moneyFormatter({ amount: totalPaid })}
            prefix={<CheckCircleOutlined style={{ color: '#52c41a', marginRight: 8 }} />}
            valueStyle={{ fontSize: 20, fontWeight: 600, color: '#52c41a' }}
          />
        </Card>
      </Col>

      <Col xs={24} sm={12} md={6}>
        <Card bordered={false} className="shadow" style={{ borderRadius: 8 }}>
          <Statistic
            title={translate('Outstanding Balance') || 'Outstanding Balance'}
            value={moneyFormatter({ amount: totalOutstanding })}
            prefix={
              <DollarOutlined
                style={{
                  color: totalOutstanding > 0 ? '#faad14' : '#52c41a',
                  marginRight: 8,
                }}
              />
            }
            valueStyle={{
              fontSize: 20,
              fontWeight: 600,
              color: totalOutstanding > 0 ? '#faad14' : '#52c41a',
            }}
          />
        </Card>
      </Col>

      <Col xs={24} sm={12} md={6}>
        <Card bordered={false} className="shadow" style={{ borderRadius: 8 }}>
          <Statistic
            title={
              overdueCount > 0
                ? `${overdueCount} ${translate('Overdue Invoices') || 'Overdue'}`
                : translate('Overdue Invoices') || 'Overdue'
            }
            value={moneyFormatter({ amount: totalOverdue })}
            prefix={
              <AlertOutlined
                style={{
                  color: overdueCount > 0 ? '#ff4d4f' : '#8c8c8c',
                  marginRight: 8,
                }}
              />
            }
            valueStyle={{
              fontSize: 20,
              fontWeight: 600,
              color: overdueCount > 0 ? '#ff4d4f' : '#8c8c8c',
            }}
          />
        </Card>
      </Col>
    </Row>
  );
}
