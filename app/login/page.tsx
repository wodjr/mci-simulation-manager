'use client';

import { useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense } from 'react';

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <AutoRedirect />
    </Suspense>
  );
}

function AutoRedirect() {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    router.replace(searchParams.get('next') || '/');
  }, [router, searchParams]);

  return null;
}
