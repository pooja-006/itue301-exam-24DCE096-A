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
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [visitFilter, setVisitFilter] = useState("all");

  useEffect(() => {
    let active = true;

    apiClient
      .get("/v1/appointments/my")
      .then((response) => {
        if (active) setAppointments(response.data.data.appointments);
      })
      .catch((requestError) => {
        if (active) setError(apiErrorMessage(requestError));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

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

  async function cancelAppointment(appointmentId) {
    setCancellingId(appointmentId);
    setError("");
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
      setError(apiErrorMessage(requestError));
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

      <FeedbackMessage>{error}</FeedbackMessage>
      <FeedbackMessage kind="success">{success}</FeedbackMessage>
      {loading ? (
        <p className="panel">Loading your appointments...</p>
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
                  ? () => cancelAppointment(appointment._id)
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
