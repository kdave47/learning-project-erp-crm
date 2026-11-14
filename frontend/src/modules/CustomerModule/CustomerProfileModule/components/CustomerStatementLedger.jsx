import { useMemo } from 'react';
import { Table, Tag, Button, Empty, Row, Col, Typography, Divider } from 'antd';
import { PrinterOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import useMoney from '@/settings/useMoney';
import useDate from '@/settings/useDate';
import useLanguage from '@/locale/useLanguage';

const { Title, Text } = Typography;

export default function CustomerStatementLedger({ invoices = [], payments = [], client }) {
  const navigate = useNavigate();
  const { moneyFormatter } = useMoney();
  const { dateFormat } = useDate();
  const translate = useLanguage();

  const { ledgerData, totalCharges, totalCredits, endingBalance } = useMemo(() => {
    const events = [];
    let charges = 0;
    let credits = 0;

    invoices.forEach((inv) => {
      const invTotal = inv.total || 0;
      charges += invTotal;
      events.push({
        _id: `inv-${inv._id}`,
        rawDate: new Date(inv.date || 0),
        date: inv.date,
        type: 'INVOICE',
        ref: `#${inv.number}/${inv.year}`,
        targetId: inv._id,
        charge: invTotal,
        credit: 0,
        notes: inv.notes || '',
      });
    });

    payments.forEach((pay) => {
      const payAmount = pay.amount || 0;
      credits += payAmount;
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
        credit: payAmount,
        notes: pay.ref || '',
      });
    });

    // Sort chronologically ascending
    events.sort((a, b) => a.rawDate - b.rawDate);

    // Compute running balance
    let running = 0;
    const computed = events.map((event) => {
      running = running + event.charge - event.credit;
      return {
        ...event,
        balance: Math.round(running * 100) / 100,
      };
    });

    return {
      ledgerData: computed,
      totalCharges: Math.round(charges * 100) / 100,
      totalCredits: Math.round(credits * 100) / 100,
      endingBalance: Math.round(running * 100) / 100,
    };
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
          className="print-plain-text"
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
      {/* Print stylesheet */}
      <style>{`
        @media print {
          body {
            background: #ffffff !important;
            font-size: 12px !important;
          }
          .no-print,
          aside,
          header,
          .ant-layout-sider,
          .ant-layout-header,
          .ant-tabs-nav,
          .ant-btn {
            display: none !important;
          }
          .statement-print-header {
            display: block !important;
            margin-bottom: 24px;
          }
          .print-plain-text {
            color: #000000 !important;
            text-decoration: none !important;
          }
          .ant-table {
            font-size: 11px !important;
          }
          .ant-card {
            box-shadow: none !important;
            border: none !important;
          }
        }
        @media screen {
          .statement-print-header {
            display: none;
          }
        }
      `}</style>

      {/* Printable Statement Header (visible only when printing) */}
      <div className="statement-print-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '2px solid #1890ff', paddingBottom: 16 }}>
          <div>
            <Title level={2} style={{ margin: 0, color: '#1890ff' }}>
              STATEMENT OF ACCOUNT
            </Title>
            <Text type="secondary">Generated on {dayjs().format(dateFormat)}</Text>
          </div>
          <div style={{ textAlign: 'right' }}>
            <Title level={4} style={{ margin: 0 }}>{client?.name}</Title>
            <div>{client?.email}</div>
            <div>{client?.phone}</div>
            <div>{client?.address}</div>
          </div>
        </div>
      </div>

      {/* Ledger Action & Summary Bar */}
      <div
        className="no-print"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 16,
          marginBottom: 16,
          padding: '12px 16px',
          background: '#fafafa',
          borderRadius: 6,
        }}
      >
        <Row gutter={[24, 8]} style={{ flex: 1 }}>
          <Col>
            <Text type="secondary">{translate('Total Charges') || 'Total Charges'}: </Text>
            <Text strong>{moneyFormatter({ amount: totalCharges })}</Text>
          </Col>
          <Col>
            <Text type="secondary">{translate('Total Payments') || 'Total Payments'}: </Text>
            <Text strong style={{ color: '#52c41a' }}>{moneyFormatter({ amount: totalCredits })}</Text>
          </Col>
          <Col>
            <Text type="secondary">{translate('Net Balance') || 'Net Balance'}: </Text>
            <Text strong style={{ color: endingBalance > 0 ? '#faad14' : '#52c41a' }}>
              {moneyFormatter({ amount: endingBalance })}
            </Text>
          </Col>
        </Row>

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
