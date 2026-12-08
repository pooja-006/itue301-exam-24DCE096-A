import { useEffect, useState } from "react";
import apiClient from "../api/client.js";
import FeedbackMessage from "../components/FeedbackMessage.jsx";
import apiErrorMessage from "../utils/apiError.js";
import {
  formatAppointmentDate,
  formatAppointmentTime,
} from "../utils/appointmentFormat.js";

const weekdays = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

const statusLabels = {
  pending: "Booked",
  confirmed: "Confirmed",
  completed: "Completed",
  cancelled: "Cancelled",
};

function DoctorPanel() {
  const [doctor, setDoctor] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingAvailability, setSavingAvailability] = useState(false);
  const [updatingAppointmentId, setUpdatingAppointmentId] = useState("");
  const [availability, setAvailability] = useState([]);
  const [draftSlot, setDraftSlot] = useState({
    dayOfWeek: "1",
    startTime: "09:00",
    endTime: "17:00",
  });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let active = true;

    Promise.all([
      apiClient.get("/v1/doctors/me"),
      apiClient.get("/v1/appointments/doctor"),
    ])
      .then(([doctorResponse, appointmentResponse]) => {
        if (!active) return;
        const profile = doctorResponse.data.data.doctor;
        setDoctor(profile);
        setAvailability(profile.availability || []);
        setAppointments(appointmentResponse.data.data.appointments);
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

  function addAvailability() {
    const nextSlot = {
      dayOfWeek: Number(draftSlot.dayOfWeek),
      startTime: draftSlot.startTime,
      endTime: draftSlot.endTime,
    };
    if (nextSlot.startTime >= nextSlot.endTime) {
      setError("Availability end time must be later than its start time.");
      return;
    }
    setAvailability((current) => [...current, nextSlot]);
    setError("");
    setSuccess("");
  }

  function removeAvailability(indexToRemove) {
    setAvailability((current) =>
      current.filter((slot, index) => index !== indexToRemove),
    );
    setSuccess("");
  }

  async function saveAvailability(updates) {
    if (!doctor) return;
    setSavingAvailability(true);
    setError("");
    setSuccess("");
    try {
      const response = await apiClient.patch(`/v1/doctors/${doctor._id}`, updates);
      const updatedDoctor = response.data.data.doctor;
      setDoctor(updatedDoctor);
      setAvailability(updatedDoctor.availability || []);
      setSuccess("Doctor availability was updated.");
    } catch (requestError) {
      setError(apiErrorMessage(requestError));
    } finally {
      setSavingAvailability(false);
    }
  }

  async function updateAppointmentStatus(appointmentId, status) {
    setUpdatingAppointmentId(appointmentId);
    setError("");
    setSuccess("");
    try {
      const response = await apiClient.patch(
        `/v1/appointments/${appointmentId}/status`,
        { status },
      );
      const updatedAppointment = response.data.data.appointment;
      setAppointments((current) =>
        current.map((appointment) =>
          appointment._id === appointmentId
            ? {
                ...appointment,
                ...updatedAppointment,
                patient: appointment.patient,
                doctor: appointment.doctor,
              }
            : appointment,
        ),
      );
      setSuccess(`Appointment ${updatedAppointment.appointmentNumber} is now ${status}.`);
    } catch (requestError) {
      setError(apiErrorMessage(requestError));
    } finally {
      setUpdatingAppointmentId("");
    }
  }

  if (loading) {
    return <main className="page"><p className="panel">Loading doctor panel...</p></main>;
  }

  if (!doctor) {
    return (
      <main className="page">
        <FeedbackMessage>{error || "Doctor profile could not be loaded."}</FeedbackMessage>
      </main>
    );
  }

  return (
    <main className="page">
      <div className="page-heading">
        <p className="eyebrow">Doctor workspace</p>
        <h1>{doctor.name}</h1>
        <p className="muted">{doctor.specialization}</p>
      </div>

      <FeedbackMessage>{error}</FeedbackMessage>
      <FeedbackMessage kind="success">{success}</FeedbackMessage>

      <section className="panel doctor-availability">
        <div className="section-heading">
          <div>
            <h2>Availability</h2>
            <p className="muted">Appointment times and weekly hours use UTC.</p>
          </div>
          <label className="toggle-label">
            <input
              checked={doctor.isAvailable}
              disabled={savingAvailability}
              onChange={(event) =>
                saveAvailability({ isAvailable: event.target.checked })
              }
              type="checkbox"
            />
            Accepting appointments
          </label>
        </div>

        <div className="availability-list">
          {availability.length === 0 ? (
            <p className="muted">No weekly hours set.</p>
          ) : (
            availability.map((slot, index) => (
              <div className="availability-item" key={`${slot.dayOfWeek}-${slot.startTime}-${index}`}>
                <span>
                  {weekdays[slot.dayOfWeek]} · {slot.startTime}–{slot.endTime}
                </span>
                <button
                  aria-label={`Remove ${weekdays[slot.dayOfWeek]} availability`}
                  className="text-button text-danger"
                  onClick={() => removeAvailability(index)}
                  type="button"
                >
                  Remove
                </button>
              </div>
            ))
          )}
        </div>

        <div className="availability-form">
          <label>
            Day
            <select
              onChange={(event) =>
                setDraftSlot((current) => ({ ...current, dayOfWeek: event.target.value }))
              }
              value={draftSlot.dayOfWeek}
            >
              {weekdays.map((day, index) => (
                <option key={day} value={index}>{day}</option>
              ))}
            </select>
          </label>
          <label>
            From (UTC)
            <input
              onChange={(event) =>
                setDraftSlot((current) => ({ ...current, startTime: event.target.value }))
              }
              type="time"
              value={draftSlot.startTime}
            />
          </label>
          <label>
            To (UTC)
            <input
              onChange={(event) =>
                setDraftSlot((current) => ({ ...current, endTime: event.target.value }))
              }
              type="time"
              value={draftSlot.endTime}
            />
          </label>
          <button className="button button-secondary" onClick={addAvailability} type="button">
            Add hours
          </button>
        </div>
        <button
          className="button button-primary"
          disabled={savingAvailability}
          onClick={() => saveAvailability({ availability })}
          type="button"
        >
          {savingAvailability ? "Saving..." : "Save weekly hours"}
        </button>
      </section>

      <section className="doctor-appointments">
        <div className="page-heading">
          <h2>Appointments</h2>
          <p className="muted">Review requests and update their status.</p>
        </div>
        {appointments.length === 0 ? (
          <div className="empty-state">
            <h3>No appointments yet</h3>
            <p>Patient bookings will appear here.</p>
          </div>
        ) : (
          <div className="appointment-list">
            {appointments.map((appointment) => (
              <article className="appointment-card doctor-appointment-card" key={appointment._id}>
                <div className="appointment-card-main">
                  <div className="appointment-card-heading">
                    <div>
                      <p className="eyebrow">Appointment {appointment.appointmentNumber}</p>
                      <h3>{appointment.patient?.name || "Patient"}</h3>
                      <p className="muted">{appointment.patient?.email}</p>
                    </div>
                    <span className={`status-badge status-${appointment.status}`}>
                      {statusLabels[appointment.status] || appointment.status}
                    </span>
                  </div>
                  <div className="appointment-details">
                    <span><strong>Date</strong>{formatAppointmentDate(appointment.appointmentDate)}</span>
                    <span><strong>Time</strong>{formatAppointmentTime(appointment.appointmentDate)}</span>
                    <span>
                      <strong>Visit type</strong>
                      {appointment.consultationType === "video" ? (
                        <span className="video-tag">VIDEO</span>
                      ) : (
                        "In person"
                      )}
                    </span>
                    <span><strong>Fee</strong>₹{appointment.fee}</span>
                  </div>
                </div>
                <div className="appointment-actions">
                  {appointment.status === "pending" && (
                    <button
                      className="button button-secondary"
                      disabled={updatingAppointmentId === appointment._id}
                      onClick={() => updateAppointmentStatus(appointment._id, "confirmed")}
                      type="button"
                    >
                      Confirm
                    </button>
                  )}
                  {appointment.status === "confirmed" &&
                    new Date(appointment.appointmentDate) <= new Date() && (
                      <button
                        className="button button-primary"
                        disabled={updatingAppointmentId === appointment._id}
                        onClick={() => updateAppointmentStatus(appointment._id, "completed")}
                        type="button"
                      >
                        Mark completed
                      </button>
                    )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

export default DoctorPanel;
