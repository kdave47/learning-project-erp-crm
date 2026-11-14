import { useMemo } from 'react';
import { Table, Tag, Button, Empty } from 'antd';
import { PrinterOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import useMoney from '@/settings/useMoney';
import useDate from '@/settings/useDate';
import useLanguage from '@/locale/useLanguage';

export default function CustomerStatementLedger({ invoices = [], payments = [], client }) {
  const navigate = useNavigate();
  const { moneyFormatter } = useMoney();
  const { dateFormat } = useDate();
  const translate = useLanguage();

  const ledgerData = useMemo(() => {
    const events = [];

    invoices.forEach((inv) => {
      events.push({
        _id: `inv-${inv._id}`,
        rawDate: new Date(inv.date || 0),
        date: inv.date,
        type: 'INVOICE',
        ref: `#${inv.number}/${inv.year}`,
        targetId: inv._id,
        charge: inv.total || 0,
        credit: 0,
        notes: inv.notes || '',
      });
    });

    payments.forEach((pay) => {
      const invRef =
        pay.invoice && typeof pay.invoice === 'object'
          ? `(Inv #${pay.invoice.number}/${pay.invoice.year})`
          : '';
      events.push({
        _id: `pay-${pay._id}`,
        rawDate: new Date(pay.date || 0),
        date: pay.date,
        type: 'PAYMENT',
        ref: `#${pay.number} ${invRef}`.trim(),
        targetId: pay._id,
        charge: 0,
        credit: pay.amount || 0,
        notes: pay.ref || '',
      });
    });

    // Sort chronologically ascending
    events.sort((a, b) => a.rawDate - b.rawDate);

    // Compute running balance
    let running = 0;
    return events.map((event) => {
      running = running + event.charge - event.credit;
      return {
        ...event,
        balance: Math.round(running * 100) / 100,
      };
    });
  }, [invoices, payments]);

  const columns = [
    {
      title: translate('Date') || 'Date',
      dataIndex: 'date',
      key: 'date',
      render: (date) => (date ? dayjs(date).format(dateFormat) : '—'),
    },
    {
      title: translate('Type') || 'Type',
      dataIndex: 'type',
      key: 'type',
      render: (type) =>
        type === 'INVOICE' ? (
          <Tag color="blue">{translate('Invoice') || 'Invoice'}</Tag>
        ) : (
          <Tag color="green">{translate('Payment') || 'Payment'}</Tag>
        ),
    },
    {
      title: translate('Reference') || 'Reference',
      dataIndex: 'ref',
      key: 'ref',
      render: (ref, record) => (
        <Button
          type="link"
          style={{ padding: 0 }}
          onClick={() =>
            navigate(
              record.type === 'INVOICE'
                ? `/invoice/read/${record.targetId}`
                : `/payment/read/${record.targetId}`
            )
          }
        >
          {ref}
        </Button>
      ),
    },
    {
      title: translate('Charges (Billed)') || 'Charges (+)',
      dataIndex: 'charge',
      key: 'charge',
      align: 'right',
      render: (charge) => (charge > 0 ? moneyFormatter({ amount: charge }) : '—'),
    },
    {
      title: translate('Credits (Paid)') || 'Credits (-)',
      dataIndex: 'credit',
      key: 'credit',
      align: 'right',
      render: (credit) =>
        credit > 0 ? (
          <span style={{ color: '#52c41a' }}>{moneyFormatter({ amount: credit })}</span>
        ) : (
          '—'
        ),
    },
    {
      title: translate('Running Balance') || 'Balance',
      dataIndex: 'balance',
      key: 'balance',
      align: 'right',
      render: (balance) => (
        <span style={{ fontWeight: 600, color: balance > 0 ? '#faad14' : '#52c41a' }}>
          {moneyFormatter({ amount: balance })}
        </span>
      ),
    },
  ];

  const handlePrint = () => {
    window.print();
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 16 }}>
        <Button icon={<PrinterOutlined />} onClick={handlePrint} className="no-print">
          {translate('Print Statement') || 'Print Statement'}
        </Button>
      </div>

      <Table
        columns={columns}
        dataSource={ledgerData}
        rowKey="_id"
        pagination={false}
        locale={{
          emptyText: (
            <Empty
              description={
                translate('No Transactions Found') ||
                'No transactions recorded for this customer yet'
              }
            />
          ),
        }}
      />
    </div>
  );
}
