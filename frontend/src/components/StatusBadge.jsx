const styles = {
  SCHEDULED: "bg-slate-100 text-slate-700",
  ON_TIME: "bg-green-100 text-green-700",
  DELAYED: "bg-amber-100 text-amber-800",
  CANCELLED: "bg-red-100 text-red-700",
  CONFIRMED: "bg-green-100 text-green-700",
  PAID: "bg-green-100 text-green-700",
  PENDING: "bg-amber-100 text-amber-800",
  FAILED: "bg-red-100 text-red-700",
    APPROVED: "bg-green-100 text-green-700",
  REJECTED: "bg-red-100 text-red-700",
};

const labels = { ON_TIME: "On time" };

export default function StatusBadge({ status }) {
  const label = labels[status] || status.charAt(0) + status.slice(1).toLowerCase();
  return (
    <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${styles[status] || styles.SCHEDULED}`}>
      {label}
    </span>
  );
}