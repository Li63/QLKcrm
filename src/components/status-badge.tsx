const statusMap: Record<string, string> = {
  PENDING: '待处理',
  ACTIVE: '生效中',
  PAID: '已发放',
  REVERSED: '已冲正',
  CANCELLED: '已取消',
  REFUNDED: '已退款',
  APPROVED: '已通过',
  REJECTED: '已驳回'
};

export function StatusBadge({ status }: { status: string }) {
  return <span className={`badge badge-${status.toLowerCase()}`}>{statusMap[status] ?? status}</span>;
}
