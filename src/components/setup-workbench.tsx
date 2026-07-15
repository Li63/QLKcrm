'use client';

import { useState } from 'react';

type User = { id: string; name: string; role: string };
type Customer = { id: string; name: string; contracts: { id: string; code: string }[] };

async function post(path: string, body: unknown) {
  const response = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const payload = await response.json(); if (!response.ok) throw new Error(payload.error ?? 'REQUEST_FAILED'); return payload;
}

function FormBox({ title, children }: { title: string; children: React.ReactNode }) { return <section className="panel"><h2>{title}</h2>{children}</section>; }

export function SetupWorkbench({ users, customers }: { users: User[]; customers: Customer[] }) {
  const [message, setMessage] = useState('');
  const submit = (path: string) => async (form: FormData) => { try { await post(path, Object.fromEntries(form)); setMessage('已保存，页面将刷新。'); window.location.reload(); } catch (error) { setMessage(error instanceof Error ? error.message : '提交失败'); } };
  return <><p className="form-message">{message}</p><div className="content-grid">
    <FormBox title="新增员工"><form className="stack-form" action={submit('/api/users')}><input name="name" placeholder="姓名" required /><input name="email" type="email" placeholder="登录邮箱" required /><input name="password" type="password" placeholder="初始密码（至少8位）" required /><select name="role"><option value="SALES">销售</option><option value="OPERATIONS">运营</option><option value="TECH">技术</option><option value="MANAGER">主管</option><option value="HR">人事/财务</option></select><button className="primary-button">创建员工</button></form></FormBox>
    <FormBox title="新增客户"><form className="stack-form" action={submit('/api/customers')}><input name="name" placeholder="客户名称" required /><select name="currentOwnerId"><option value="">当前负责人（默认自己）</option>{users.map((user) => <option key={user.id} value={user.id}>{user.name} · {user.role}</option>)}</select><button className="primary-button">创建客户</button></form></FormBox>
    <FormBox title="新增合同"><form className="stack-form" action={submit('/api/contracts')}><select name="customerId" required><option value="">选择客户</option>{customers.map((customer) => <option key={customer.id} value={customer.id}>{customer.name}</option>)}</select><input name="code" placeholder="合同编号（可选）" /><label>开始日<input name="startsAt" type="date" required /></label><label>结束日<input name="endsAt" type="date" required /></label><button className="primary-button">创建合同</button></form></FormBox>
    <FormBox title="新增订单"><form className="stack-form" action={submit('/api/orders')}><select name="customerId" required><option value="">选择客户</option>{customers.map((customer) => <option key={customer.id} value={customer.id}>{customer.name}</option>)}</select><select name="contractId"><option value="">不关联合同</option>{customers.flatMap((customer) => customer.contracts.map((contract) => <option key={contract.id} value={contract.id}>{customer.name} · {contract.code}</option>))}</select><select name="businessType"><option value="OPERATIONS">代运营续费</option><option value="SOFTWARE">技术软件</option></select><input name="amountCents" type="number" min="1" placeholder="订单金额（分）" required /><button className="primary-button">创建订单</button></form></FormBox>
  </div></>;
}
