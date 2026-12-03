import { useCallback, useEffect, useState } from "react";
import { api, errorMessage } from "../lib/api";

export const ACTIVE = ["PENDING", "ACCEPTED"];

export const usePatientAppointments = () => {
  const [items, setItems] = useState(null);
  const [cutoff, setCutoff] = useState(24);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    api
      .get("/appointments/mine")
      .then(({ data }) => {
        setItems(data.appointments);
        setCutoff(data.cancelCutoffHours);
        setError("");
      })
      .catch((err) => {
        setError(errorMessage(err));
        setItems([]);
      });
  }, []);

  useEffect(load, [load]);

  const replace = (updated) => setItems((list) => list.map((a) => (a.id === updated.id ? updated : a)));

  const now = Date.now();
  const upcoming = (items || [])
    .filter((a) => ACTIVE.includes(a.status) && new Date(a.startsAt).getTime() > now)
    .sort((a, b) => new Date(a.startsAt) - new Date(b.startsAt));
  const past = (items || []).filter((a) => !upcoming.includes(a));
  const canChange = (a) => ACTIVE.includes(a.status) && new Date(a.startsAt).getTime() - Date.now() > cutoff * 36e5;

  return { items, upcoming, past, cutoff, error, reload: load, replace, canChange };
};
