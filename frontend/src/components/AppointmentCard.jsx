import { formatAppointmentDate } from "../utils/appointmentFormat.js";

const statusLabels = {
  pending: "Booked",
  booked: "Booked",
  confirmed: "Confirmed",
  completed: "Completed",
  cancelled: "Cancelled",
};

function AppointmentCard({
  appointmentNo,
  doctorName,
  date,
  timeSlot,
  visitType,
  status,
  fee,
  onCancel,
}) {
  const normalizedStatus = String(status).toLowerCase();
  const canCancel =
    ["booked", "pending"].includes(normalizedStatus) && typeof onCancel === "function";
  const isVideo = String(visitType).toLowerCase() === "video";

  return (
    <article className="appointment-card">
      <div className="appointment-card-main">
        <div className="appointment-card-heading">
          <div>
            <p className="eyebrow">Appointment {appointmentNo}</p>
            <h2>{doctorName}</h2>
          </div>
          <span className={`status-badge status-${normalizedStatus}`}>
            {statusLabels[normalizedStatus] || status}
          </span>
        </div>
        <div className="appointment-details">
          <span><strong>Date</strong>{formatAppointmentDate(date)}</span>
          <span><strong>Time</strong>{timeSlot}</span>
          <span>
            <strong>Visit type</strong>
            {isVideo ? <span className="video-tag">VIDEO</span> : "In person"}
          </span>
          <span>
            <strong>Fee</strong>
            {new Intl.NumberFormat("en-IN", {
              style: "currency",
              currency: "INR",
              maximumFractionDigits: 0,
            }).format(Number(fee))}
          </span>
        </div>
      </div>
      {canCancel && (
        <button className="button button-danger" onClick={onCancel} type="button">
          Cancel
        </button>
      )}
    </article>
  );
}

export default AppointmentCard;
