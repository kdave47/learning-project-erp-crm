import { Table, Tag, Button, Empty } from 'antd';
import { EyeOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import useMoney from '@/settings/useMoney';
import useDate from '@/settings/useDate';
import useLanguage from '@/locale/useLanguage';

export default function CustomerInvoicesTable({ invoices = [] }) {
  const navigate = useNavigate();
  const { moneyFormatter } = useMoney();
  const { dateFormat } = useDate();
  const translate = useLanguage();

  const columns = [
    {
      title: translate('Number') || 'Number',
      dataIndex: 'number',
      key: 'number',
      render: (num, record) => (
        <Button
          type="link"
          style={{ padding: 0, fontWeight: 500 }}
          onClick={() => navigate(`/invoice/read/${record._id}`)}
        >
          #{num}/{record.year}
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
      title: translate('Due Date') || 'Due Date',
      dataIndex: 'expiredDate',
      key: 'expiredDate',
      render: (date) => (date ? dayjs(date).format(dateFormat) : '—'),
    },
    {
      title: translate('Total') || 'Total',
      dataIndex: 'total',
      key: 'total',
      align: 'right',
      render: (total) => moneyFormatter({ amount: total }),
    },
    {
      title: translate('Balance Due') || 'Balance Due',
      key: 'balance',
      align: 'right',
      render: (_, record) => {
        const balance = Math.max(0, (record.total || 0) - (record.credit || 0));
        return (
          <span style={{ color: balance > 0 ? '#faad14' : '#52c41a', fontWeight: 500 }}>
            {moneyFormatter({ amount: balance })}
          </span>
        );
      },
    },
    {
      title: translate('Status') || 'Status',
      key: 'status',
      align: 'center',
      render: (_, record) => {
        const isExpired = record.expiredDate ? new Date(record.expiredDate) < new Date() : false;
        const isOverdue = record.isOverdue || (isExpired && record.paymentStatus !== 'paid');

        let statusColor = 'default';
        if (record.paymentStatus === 'paid') statusColor = 'green';
        else if (record.paymentStatus === 'partially') statusColor = 'orange';
        else if (record.paymentStatus === 'unpaid') statusColor = 'magenta';

        return (
          <>
            <Tag color={statusColor} style={{ textTransform: 'uppercase' }}>
              {translate(record.paymentStatus) || record.paymentStatus}
            </Tag>
            {isOverdue && (
              <Tag color="red" style={{ textTransform: 'uppercase' }}>
                {translate('overdue') || 'Overdue'}
              </Tag>
            )}
          </>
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
          onClick={() => navigate(`/invoice/read/${record._id}`)}
        >
          {translate('View') || 'View'}
        </Button>
      ),
    },
  ];

  return (
    <Table
      columns={columns}
      dataSource={invoices}
      rowKey="_id"
      pagination={{ pageSize: 8 }}
      locale={{ emptyText: <Empty description={translate('No Invoices Found') || 'No invoices for this customer yet'} /> }}
    />
  );
}
