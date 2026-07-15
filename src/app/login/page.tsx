'use client';

import { FormEvent, useState } from 'react';
import { signIn } from 'next-auth/react';
import styles from './login.module.css';

export default function LoginPage() {
  const [error, setError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const result = await signIn('credentials', { email: form.get('email'), password: form.get('password'), redirect: false });
    if (result?.error) setError('账号、密码错误或账号已停用。');
    else window.location.assign('/');
  }

  return <main className={styles.page}><form className={styles.card} onSubmit={submit}><div className={styles.brand}><span className={styles.dot} />GEO销售CRM</div><h1>登录内部系统</h1><p>使用公司分配的账号访问薪酬与业务数据。</p><label>邮箱<input name="email" type="email" required autoComplete="email" /></label><label>密码<input name="password" type="password" minLength={8} required autoComplete="current-password" /></label>{error && <p className={styles.error} role="alert">{error}</p>}<button className={styles.button} type="submit">登录</button></form></main>;
}
