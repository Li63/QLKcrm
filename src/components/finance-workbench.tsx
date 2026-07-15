'use client';
import { useState } from 'react';

type Order = { id: string; code: string; businessType: string; amountCents: number; customer: { name: string }; status: string };
async function post(path: string, body: unknown) { const response = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); const payload = await response.json(); if (!response.ok) throw new Error(payload.error ?? 'REQUEST_FAILED'); return payload; }

export function FinanceWorkbench({ orders }: { orders: Order[] }) {
  const [message, setMessage] = useState('');
  const submit = (path: string) => async (form: FormData) => { try { await post(path, { orderId: form.get('orderId'), amountCents: Number(form.get('amountCents')), confirmedAt: form.get('date'), refundedAt: form.get('date') }); setMessage('已保存，页面将刷新。'); window.location.reload(); } catch (error) { setMessage(error instanceof Error ? error.message : '提交失败'); } };
  const active = orders.filter((order) => order.status === 'ACTIVE');
  return <><p className="form-message">{message}</p><div className="content-grid"><section className="panel"><h2>确认回款</h2><form className="stack-form" action={submit('/api/receipts')}><select name="orderId" required><option value="">选择订单</option>{active.map((order) => <option key={order.id} value={order.id}>{order.customer.name} · {order.code} · {order.businessType}</option>)}</select><input name="amountCents" type="number" min="1" placeholder="到账金额（分）" required /><label>到账日期<input name="date" type="datetime-local" /></label><button className="primary-button">确认并生成提成</button></form></section><section className="panel"><h2>登记退款</h2><form className="stack-form" action={submit('/api/refunds')}><select name="orderId" required><option value="">选择订单</option>{active.map((order) => <option key={order.id} value={order.id}>{order.customer.name} · {order.code}</option>)}</select><input name="amountCents" type="number" min="1" placeholder="退款金额（分）" required /><label>退款日期<input name="date" type="datetime-local" /></label><button className="outline-button">登记退款并冲正</button></form></section></div></>;
}
