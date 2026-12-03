import { useState } from "react";
import { toast } from "sonner";
import { Mail, Phone, Reply, Trash2 } from "lucide-react";
import { api, errorMessage } from "../lib/api";
import { useFetch } from "../lib/useFetch";
import { fullName, relativeTime } from "../lib/format";
import { Empty, ErrorBox, PageHeader, TableSkeleton } from "../components/ui";
import { AnimatePresence, Collapse, EASE_OUT, SPRING, motion } from "../lib/motion";

const Messages = () => {
  const { data, error, loading, reload, setData } = useFetch("/messages", (d) => d.messages);
  const [openId, setOpenId] = useState(null);

  const setRead = async (m, read) => {
    setData((list) => list.map((x) => (x.id === m.id ? { ...x, read } : x)));
    api.patch(`/messages/${m.id}`, { read }).catch((err) => toast.error(errorMessage(err)));
  };

  const toggle = (m) => {
    setOpenId((id) => (id === m.id ? null : m.id));
    if (!m.read) setRead(m, true);
  };

  const remove = async (m) => {
    if (!window.confirm(`Delete the message from ${fullName(m)}?`)) return;
    try {
      await api.delete(`/messages/${m.id}`);
      setData((list) => list.filter((x) => x.id !== m.id));
      toast.success("Message deleted");
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const unread = data?.filter((m) => !m.read).length || 0;

  return (
    <>
      <PageHeader
        title="Messages"
        description={data ? `${data.length} total · ${unread} unread` : "Sent through the contact form on the website."}
      />

      {loading && !data ? (
        <TableSkeleton />
      ) : error ? (
        <ErrorBox message={error} onRetry={reload} />
      ) : data.length === 0 ? (
        <Empty icon={Mail} title="Inbox is empty">Messages from the website contact form will show up here.</Empty>
      ) : (
        <ul className="card inbox">
          <AnimatePresence initial={false}>
          {data.map((m) => {
            const open = openId === m.id;
            return (
              <motion.li
                key={m.id}
                layout
                className={`inbox-item ${m.read ? "" : "unread"} ${open ? "open" : ""}`}
                exit={{ opacity: 0, transform: "translateX(-16px)", transition: { duration: 0.2, ease: EASE_OUT } }}
                transition={SPRING}
              >
                <button className="inbox-row" onClick={() => toggle(m)} aria-expanded={open}>
                  <span className="dot" aria-label={m.read ? undefined : "Unread"} />
                  <span className="inbox-from">{fullName(m)}</span>
                  <span className="inbox-preview">{m.message}</span>
                  <span className="inbox-time">{relativeTime(m.createdAt)}</span>
                </button>
                <Collapse open={open}>
                  <div className="inbox-body">
                    <p>{m.message}</p>
                    <div className="inbox-meta">
                      <a href={`mailto:${m.email}`} className="plain-link"><Mail size={14} aria-hidden="true" /> {m.email}</a>
                      <a href={`tel:${m.phone}`} className="plain-link"><Phone size={14} aria-hidden="true" /> {m.phone}</a>
                    </div>
                    <div className="inbox-actions">
                      <a className="btn btn-primary btn-sm" href={`mailto:${m.email}?subject=${encodeURIComponent("Your message to ZeeCare")}`}>
                        <Reply size={14} aria-hidden="true" /> Reply
                      </a>
                      <button className="btn btn-ghost btn-sm" onClick={() => setRead(m, false)}>Mark unread</button>
                      <button className="btn btn-ghost btn-sm danger" onClick={() => remove(m)}>
                        <Trash2 size={14} aria-hidden="true" /> Delete
                      </button>
                    </div>
                  </div>
                </Collapse>
              </motion.li>
            );
          })}
          </AnimatePresence>
        </ul>
      )}
    </>
  );
};

export default Messages;
