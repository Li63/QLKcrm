'use client';

import { useState } from 'react';

async function post(path: string, body: unknown) {
  const response = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.error ?? 'REQUEST_FAILED');
  return payload;
}

export function LeadCreateForm() {
  const [message, setMessage] = useState('');
  async function submit(form: FormData) {
    try {
      await post('/api/leads', { name: form.get('name'), companyName: form.get('companyName'), phone: form.get('phone'), source: form.get('source') });
      setMessage('客资已录入。'); window.location.reload();
    } catch (error) { setMessage(error instanceof Error ? error.message : '提交失败'); }
  }
  return <form className="inline-form" action={submit}><input name="name" placeholder="联系人姓名" required /><input name="companyName" placeholder="公司名称" /><input name="phone" placeholder="联系方式" required /><input name="source" placeholder="来源" required /><button className="primary-button">录入客资</button><small>{message}</small></form>;
}

export function InvalidationForm({ leadId }: { leadId: string }) {
  const [open, setOpen] = useState(false); const [message, setMessage] = useState('');
  async function submit(form: FormData) {
    try {
      await post(`/api/leads/${leadId}/invalidation`, { reason: form.get('reason'), contactCheckResult: form.get('contactCheckResult'), touches: [form.get('touch')] });
      setMessage('已提交，等待裁决。'); window.location.reload();
    } catch (error) { setMessage(error instanceof Error ? error.message : '提交失败'); }
  }
  if (!open) return <button className="outline-button" onClick={() => setOpen(true)}>提交无效</button>;
  return <form className="compact-form" action={submit}><input name="reason" placeholder="无效原因" required /><input name="contactCheckResult" placeholder="联系方式校验结果" required /><input name="touch" placeholder="触达记录" required /><button className="primary-button">提交</button><small>{message}</small></form>;
}

export function DecisionForm({ leadId }: { leadId: string }) {
  const [open, setOpen] = useState(false); const [message, setMessage] = useState('');
  async function submit(form: FormData) {
    try {
      await post(`/api/leads/${leadId}/decision`, { decision: form.get('decision'), reason: form.get('reason') });
      setMessage('裁决已保存。'); window.location.reload();
    } catch (error) { setMessage(error instanceof Error ? error.message : '提交失败'); }
  }
  if (!open) return <button className="outline-button" onClick={() => setOpen(true)}>裁决</button>;
  return <form className="compact-form" action={submit}><select name="decision"><option value="VALID">裁定有效</option><option value="INVALID">裁定无效</option></select><input name="reason" placeholder="裁决理由" required /><button className="primary-button">确认</button><small>{message}</small></form>;
}
