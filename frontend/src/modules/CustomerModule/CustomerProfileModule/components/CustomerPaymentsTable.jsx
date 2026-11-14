import { Table, Button, Empty } from 'antd';
import { EyeOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import useMoney from '@/settings/useMoney';
import useDate from '@/settings/useDate';
import useLanguage from '@/locale/useLanguage';

export default function CustomerPaymentsTable({ payments = [] }) {
  const navigate = useNavigate();
  const { moneyFormatter } = useMoney();
  const { dateFormat } = useDate();
  const translate = useLanguage();

  const columns = [
    {
      title: translate('Receipt') || 'Receipt #',
      dataIndex: 'number',
      key: 'number',
      render: (num, record) => (
        <Button
          type="link"
          style={{ padding: 0, fontWeight: 500 }}
          onClick={() => navigate(`/payment/read/${record._id}`)}
        >
          #{num}
        </Button>
      ),
    },
    {
      title: translate('Date') || 'Date',
      dataIndex: 'date',
      key: 'date',
      render: (date) => (date ? dayjs(date).format(dateFormat) : '—'),
    },
    {
      title: translate('Amount') || 'Amount',
      dataIndex: 'amount',
      key: 'amount',
      align: 'right',
      render: (amount) => (
        <span style={{ color: '#52c41a', fontWeight: 600 }}>
          {moneyFormatter({ amount })}
        </span>
      ),
    },
    {
      title: translate('Reference') || 'Reference',
      dataIndex: 'ref',
      key: 'ref',
      render: (ref) => ref || '—',
    },
    {
      title: translate('Related Invoice') || 'Related Invoice',
      dataIndex: 'invoice',
      key: 'invoice',
      render: (invoice) => {
        if (!invoice) return '—';
        const invId = typeof invoice === 'object' ? invoice._id : invoice;
        const invLabel =
          typeof invoice === 'object' && invoice.number
            ? `#${invoice.number}/${invoice.year}`
            : 'View Invoice';
        return (
          <Button
            type="link"
            size="small"
            style={{ padding: 0 }}
            onClick={() => navigate(`/invoice/read/${invId}`)}
          >
            {invLabel}
          </Button>
        );
      },
    },
    {
      title: translate('Action') || 'Action',
      key: 'action',
      align: 'center',
      render: (_, record) => (
        <Button
          type="text"
          icon={<EyeOutlined />}
          size="small"
          onClick={() => navigate(`/payment/read/${record._id}`)}
        >
          {translate('View') || 'View'}
        </Button>
      ),
    },
  ];

  return (
    <Table
      columns={columns}
      dataSource={payments}
      rowKey="_id"
      pagination={{ pageSize: 8 }}
      locale={{ emptyText: <Empty description={translate('No Payments Found') || 'No payments recorded for this customer yet'} /> }}
    />
  );
}
