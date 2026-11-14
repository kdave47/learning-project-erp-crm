import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import PageLoader from '@/components/PageLoader';
import NotFound from '@/components/NotFound';
import { DefaultLayout } from '@/layout';
import CustomerProfileModule from '@/modules/CustomerModule/CustomerProfileModule';
import { request } from '@/request';

export default function CustomerRead() {
  const { id } = useParams();
  const [client, setClient] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSuccess, setIsSuccess] = useState(false);

  useEffect(() => {
    let isMounted = true;
    const fetchClient = async () => {
      setIsLoading(true);
      try {
        const data = await request.read({ entity: 'client', id });
        if (isMounted) {
          if (data?.success && data?.result) {
            setClient(data.result);
            setIsSuccess(true);
          } else {
            setIsSuccess(false);
          }
        }
      } catch (error) {
        if (isMounted) {
          setIsSuccess(false);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    if (id) {
      fetchClient();
    }
    return () => {
      isMounted = false;
    };
  }, [id]);

  if (isLoading) {
    return (
      <DefaultLayout>
        <PageLoader />
      </DefaultLayout>
    );
  }

  if (!isSuccess || !client) {
    return (
      <DefaultLayout>
        <NotFound entity="client" />
      </DefaultLayout>
    );
  }

  return (
    <DefaultLayout>
      <div style={{ maxWidth: 1200, margin: '24px auto', padding: '0 16px' }}>
        <CustomerProfileModule client={client} />
      </div>
    </DefaultLayout>
  );
}
