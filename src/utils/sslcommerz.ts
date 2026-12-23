const base = "https://sandbox.sslcommerz.com";

export async function initPayment(fields: Record<string, string>) {
  const body = new URLSearchParams({
    store_id: process.env.SSL_STORE_ID!,
    store_passwd: process.env.SSL_STORE_PASSWORD!,
    ...fields,
  });
  const res = await fetch(`${base}/gwprocess/v4/api.php`, { method: "POST", body });
  return (await res.json()) as { status: string; GatewayPageURL?: string };
}

export async function validatePayment(valId: string) {
  const query = new URLSearchParams({
    val_id: valId,
    store_id: process.env.SSL_STORE_ID!,
    store_passwd: process.env.SSL_STORE_PASSWORD!,
    format: "json",
  });
  const res = await fetch(`${base}/validator/api/validationserverAPI.php?${query}`);
  return (await res.json()) as { status: string; tran_id: string; amount: string };
}