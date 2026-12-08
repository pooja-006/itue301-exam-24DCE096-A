import { useEffect, useMemo, useState } from "react";
import apiClient from "../api/client.js";
import AppointmentCard from "../components/AppointmentCard.jsx";
import FeedbackMessage from "../components/FeedbackMessage.jsx";
import apiErrorMessage from "../utils/apiError.js";
import { formatAppointmentTime } from "../utils/appointmentFormat.js";

function MyAppointmentsPage() {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState("");
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [success, setSuccess] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [visitFilter, setVisitFilter] = useState("all");
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError("");

    apiClient
      .get("/v1/appointments/my")
      .then((response) => {
        if (active) setAppointments(response.data.data.appointments);
      })
      .catch((requestError) => {
        if (active) setLoadError(apiErrorMessage(requestError));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reloadCount]);

  const filteredAppointments = useMemo(
    () =>
      appointments.filter((appointment) => {
        const matchesStatus =
          statusFilter === "all" || appointment.status === statusFilter;
        const matchesVisit =
          visitFilter === "all" || appointment.consultationType === visitFilter;
        return matchesStatus && matchesVisit;
      }),
    [appointments, statusFilter, visitFilter],
  );

  async function cancelAppointment(appointmentNo) {
    const appointment = appointments.find(
      (item) => item.appointmentNumber === appointmentNo,
    );
    if (!appointment) {
      setActionError("The selected appointment could not be found. Reload and try again.");
      return;
    }

    const appointmentId = appointment._id;
    setCancellingId(appointmentId);
    setActionError("");
    setSuccess("");

    try {
      const response = await apiClient.patch(
        `/v1/appointments/${appointmentId}/cancel`,
      );
      const updatedAppointment = response.data.data.appointment;
      setAppointments((current) =>
        current.map((appointment) =>
          appointment._id === appointmentId
            ? {
                ...appointment,
                ...updatedAppointment,
                doctor: appointment.doctor,
              }
            : appointment,
        ),
      );
      setSuccess(`Appointment ${updatedAppointment.appointmentNumber} was cancelled.`);
    } catch (requestError) {
      setActionError(apiErrorMessage(requestError));
    } finally {
      setCancellingId("");
    }
  }

  return (
    <main className="page">
      <div className="page-heading page-heading-row">
        <div>
          <p className="eyebrow">Patient workspace</p>
          <h1>My appointments</h1>
          <p className="muted">Review your visits and manage upcoming bookings.</p>
        </div>
        <div className="filters" aria-label="Appointment filters">
          <label>
            Status
            <select
              onChange={(event) => setStatusFilter(event.target.value)}
              value={statusFilter}
            >
              <option value="all">All statuses</option>
              <option value="pending">Booked</option>
              <option value="confirmed">Confirmed</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </label>
          <label>
            Visit type
            <select
              onChange={(event) => setVisitFilter(event.target.value)}
              value={visitFilter}
            >
              <option value="all">All visit types</option>
              <option value="in-person">In person</option>
              <option value="video">Video</option>
            </select>
          </label>
        </div>
      </div>

      <FeedbackMessage>{actionError}</FeedbackMessage>
      <FeedbackMessage kind="success">{success}</FeedbackMessage>
      {loading ? (
        <p className="panel">Loading your appointments...</p>
      ) : loadError ? (
        <div className="empty-state">
          <h2>Could not load appointments</h2>
          <p>{loadError}</p>
          <button
            className="button button-secondary"
            onClick={() => setReloadCount((current) => current + 1)}
            type="button"
          >
            Try again
          </button>
        </div>
      ) : filteredAppointments.length === 0 ? (
        <div className="empty-state">
          <h2>No appointments found</h2>
          <p>There are no appointments matching these filters.</p>
        </div>
      ) : (
        <div className="appointment-list">
          {filteredAppointments.map((appointment) => (
            <AppointmentCard
              appointmentNo={appointment.appointmentNumber}
              date={appointment.appointmentDate}
              doctorName={appointment.doctor?.name || "Doctor"}
              fee={appointment.fee}
              key={appointment._id}
              onCancel={
                appointment.status === "pending" && cancellingId !== appointment._id
                  ? cancelAppointment
                  : undefined
              }
              status={appointment.status}
              timeSlot={formatAppointmentTime(appointment.appointmentDate)}
              visitType={appointment.consultationType}
            />
          ))}
        </div>
      )}
    </main>
  );
}

export default MyAppointmentsPage;
