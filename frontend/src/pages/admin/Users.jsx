import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { approveUser, getUsers, rejectUser } from "../../api/admin";
import Alert from "../../components/Alert";
import Button from "../../components/Button";
import Loader from "../../components/Loader";
import StatusBadge from "../../components/StatusBadge";
import { getErrorMessage } from "../../utils/errors";
import { formatDateTime } from "../../utils/format";

const FILTERS = [
  { label: "All", value: "" },
  { label: "Pending", value: "PENDING" },
  { label: "Approved", value: "APPROVED" },
  { label: "Rejected", value: "REJECTED" },
];
const VALID_STATUSES = ["PENDING", "APPROVED", "REJECTED"];

export default function Users() {
  const [searchParams, setSearchParams] = useSearchParams();
  const rawStatus = searchParams.get("status") || "";
  const status = VALID_STATUSES.includes(rawStatus) ? rawStatus : "";

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(null); // { type, text }
  const [busy, setBusy] = useState(null); // { id, action }

  useEffect(() => {
    let ignore = false;
    getUsers(status)
      .then((data) => {
        if (ignore) return;
        setUsers(data);
        setError("");
      })
      .catch((err) => !ignore && setError(getErrorMessage(err)))
      .finally(() => !ignore && setLoading(false));
    return () => {
      ignore = true;
    };
  }, [status]);

  const changeFilter = (value) => {
    if (value === status) return;
    setLoading(true);
    setNotice(null);
    setSearchParams(value ? { status: value } : {});
  };

  const handleAction = async (user, action) => {
    if (action === "reject" && !window.confirm(`Reject ${user.email}? They will not be able to log in.`)) {
      return;
    }

    setBusy({ id: user.id, action });
    setNotice(null);
    try {
      const data = action === "approve" ? await approveUser(user.id) : await rejectUser(user.id);
      const updated = data.user;

      // Update the list from the server's response; drop the row if it no longer matches the filter
      setUsers((current) =>
        status && updated.approval_status !== status
          ? current.filter((u) => u.id !== updated.id)
          : current.map((u) => (u.id === updated.id ? updated : u))
      );

      if (action === "approve" && data.email_queued === false) {
        setNotice({
          type: "warning",
          text: `${user.email} was approved, but the activation email could not be queued.`,
        });
      } else {
        setNotice({
          type: "success",
          text:
            action === "approve"
              ? `${user.email} approved. An activation email is on its way.`
              : `${user.email} rejected.`,
        });
      }
    } catch (err) {
      setNotice({ type: "error", text: getErrorMessage(err) });
    } finally {
      setBusy(null);
    }
  };

  const filterClass = (active) =>
    `rounded-full px-3 py-1 text-sm font-medium transition ${
      active ? "bg-blue-600 text-white" : "bg-white text-slate-600 border border-slate-300 hover:bg-slate-50"
    }`;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        {FILTERS.map((filter) => (
          <button key={filter.label} className={filterClass(filter.value === status)}
            onClick={() => changeFilter(filter.value)}>
            {filter.label}
          </button>
        ))}
      </div>

      {notice && <Alert type={notice.type}>{notice.text}</Alert>}
      <Alert>{error}</Alert>

      {loading ? (
        <Loader text="Loading users..." />
      ) : users.length === 0 && !error ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white py-12 text-center text-sm text-slate-500">
          {status ? `No ${status.toLowerCase()} users.` : "No users have registered yet."}
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-sm text-slate-500">{users.length} user{users.length === 1 ? "" : "s"}</p>
          {users.map((user) => {
            const rowBusy = busy?.id === user.id;
            const fullName = `${user.first_name} ${user.last_name}`.trim();
            return (
              <div key={user.id}
                className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-medium">{fullName || user.username}</p>
                    <StatusBadge status={user.approval_status} />
                  </div>
                  <p className="truncate text-sm text-slate-600">
                    {user.email}
                    {user.phone && ` · ${user.phone}`}
                  </p>
                  <p className="text-xs text-slate-400">Registered {formatDateTime(user.date_joined)}</p>
                </div>

                <div className="flex gap-2">
                  {user.approval_status !== "APPROVED" && (
                    <Button loading={rowBusy && busy.action === "approve"} disabled={rowBusy}
                      onClick={() => handleAction(user, "approve")}>
                      Approve
                    </Button>
                  )}
                  {user.approval_status !== "REJECTED" && (
                    <Button variant="danger" loading={rowBusy && busy.action === "reject"} disabled={rowBusy}
                      onClick={() => handleAction(user, "reject")}>
                      Reject
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}