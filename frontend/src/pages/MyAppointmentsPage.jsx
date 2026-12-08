import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import apiClient from "../api/client.js";
import AppointmentCard from "../components/AppointmentCard.jsx";
import FeedbackMessage from "../components/FeedbackMessage.jsx";
import apiErrorMessage from "../utils/apiError.js";
import { formatAppointmentTime } from "../utils/appointmentFormat.js";
import { useAuth } from "../context/AuthContext.jsx";

function MyAppointmentsPage() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState("");
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [success, setSuccess] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [visitFilter, setVisitFilter] = useState("all");
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadAppointments() {
      setLoading(true);
      setError("");

      try {
        const response = await apiClient.get("/v1/appointments/my");
        if (active) setAppointments(response.data.data.appointments);
      } catch (requestError) {
        if (!active) return;
        if (requestError.response?.status === 401) {
          logout();
          navigate("/", { replace: true });
          return;
        }
        setError("Unable to load your appointments. Please try again.");
      } finally {
        if (active) setLoading(false);
      }
    }

    loadAppointments();

    return () => {
      active = false;
    };
  }, [reloadCount, logout, navigate]);

  const filteredAppointments = useMemo(
    () =>
      appointments.filter((appointment) => {
        const normalizedStatus =
          appointment.status === "pending" ? "booked" : appointment.status;
        const matchesStatus = statusFilter === "all" || normalizedStatus === statusFilter;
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
      if (requestError.response?.status === 401) {
        logout();
        navigate("/", { replace: true });
        return;
      }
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
              <option value="all">All</option>
              <option value="booked">booked</option>
              <option value="checked-in">checked-in</option>
              <option value="in-consultation">in-consultation</option>
              <option value="confirmed">confirmed</option>
              <option value="completed">completed</option>
              <option value="cancelled">cancelled</option>
            </select>
          </label>
          <label>
            Visit type
            <select
              onChange={(event) => setVisitFilter(event.target.value)}
              value={visitFilter}
            >
              <option value="all">All</option>
              <option value="in-person">in-person</option>
              <option value="video">video</option>
            </select>
          </label>
        </div>
      </div>

      <FeedbackMessage>{actionError}</FeedbackMessage>
      <FeedbackMessage kind="success">{success}</FeedbackMessage>
      {loading ? (
        <p className="panel">Loading your appointments...</p>
      ) : error ? (
        <div className="empty-state">
          <p>{error}</p>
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
                ["pending", "booked"].includes(appointment.status) &&
                cancellingId !== appointment._id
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
