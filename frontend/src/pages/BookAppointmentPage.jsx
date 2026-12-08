import { useEffect, useMemo, useState } from "react";
import apiClient from "../api/client.js";
import FeedbackMessage from "../components/FeedbackMessage.jsx";
import apiErrorMessage from "../utils/apiError.js";

const timeSlots = [
  "09:00",
  "10:00",
  "11:00",
  "12:00",
  "13:00",
  "14:00",
  "15:00",
  "16:00",
];

function BookAppointmentPage() {
  const [doctors, setDoctors] = useState([]);
  const [doctorLoading, setDoctorLoading] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [form, setForm] = useState({
    doctorId: "",
    date: "",
    timeSlot: "",
    consultationType: "",
  });

  useEffect(() => {
    let active = true;

    apiClient
      .get("/v1/doctors", { params: { isAvailable: true } })
      .then((response) => {
        if (!active) return;
        const availableDoctors = response.data.data.doctors;
        setDoctors(availableDoctors);
        setForm((current) => ({
          ...current,
          doctorId: availableDoctors[0]?._id || "",
          consultationType: availableDoctors[0]?.consultationTypes[0] || "",
        }));
      })
      .catch((requestError) => {
        if (active) setError(apiErrorMessage(requestError));
      })
      .finally(() => {
        if (active) setDoctorLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const selectedDoctor = doctors.find((doctor) => doctor._id === form.doctorId);
  const fee = useMemo(() => {
    if (!selectedDoctor || !form.consultationType) return null;
    const consultationFee = selectedDoctor.consultationFees?.["in-person"];
    if (typeof consultationFee !== "number") return null;
    return form.consultationType === "video"
      ? Math.round(consultationFee * 0.8)
      : consultationFee;
  }, [selectedDoctor, form.consultationType]);

  function updateField(event) {
    const { name, value } = event.target;
    setForm((current) => {
      if (name === "doctorId") {
        const doctor = doctors.find((item) => item._id === value);
        return {
          ...current,
          doctorId: value,
          consultationType: doctor?.consultationTypes[0] || "",
        };
      }
      return { ...current, [name]: value };
    });
    setError("");
    setSuccess("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);

    try {
      const appointmentDate = new Date(`${form.date}T${form.timeSlot}:00Z`);
      if (Number.isNaN(appointmentDate.getTime())) {
        setError("Enter a valid appointment date and time.");
        return;
      }

      const response = await apiClient.post("/v1/appointments", {
        doctorId: form.doctorId,
        date: form.date,
        timeSlot: form.timeSlot,
        visitType: form.consultationType,
      });
      setSuccess(
        `Appointment ${response.data.data.appointment.appointmentNumber} has been booked.`,
      );
      setForm((current) => ({ ...current, date: "" }));
    } catch (requestError) {
      setError(apiErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="page">
      <div className="page-heading">
        <p className="eyebrow">Patient workspace</p>
        <h1>Book an appointment</h1>
        <p className="muted">Choose an available doctor and a consultation time.</p>
      </div>

      {doctorLoading ? (
        <p className="panel">Loading doctors...</p>
      ) : (
        <section className="panel form-panel">
          {doctors.length === 0 ? (
            <FeedbackMessage>
              {error || "No doctors are currently available for booking."}
            </FeedbackMessage>
          ) : (
            <form className="form-stack" onSubmit={handleSubmit}>
              <label>
                Doctor
                <select
                  name="doctorId"
                  onChange={updateField}
                  required
                  value={form.doctorId}
                >
                  {doctors.map((doctor) => (
                    <option key={doctor._id} value={doctor._id}>
                      {doctor.name} · {doctor.specialization}
                    </option>
                  ))}
                </select>
              </label>
              {selectedDoctor && (
                <p className="inline-note">
                  Consultation hours are shown in UTC.{" "}
                  {selectedDoctor.availability.length
                    ? `${selectedDoctor.availability.length} availability window(s) per week.`
                    : "No weekly hours have been set."}
                </p>
              )}
              <label>
                Consultation type
                <select
                  name="consultationType"
                  onChange={updateField}
                  required
                  value={form.consultationType}
                >
                  {selectedDoctor?.consultationTypes.map((type) => (
                    <option key={type} value={type}>
                      {type === "video" ? "Video consultation" : "In-person visit"}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Appointment date (UTC)
                <input
                  min={new Date().toISOString().slice(0, 10)}
                  name="date"
                  onChange={updateField}
                  required
                  type="date"
                  value={form.date}
                />
              </label>
              <label>
                Time slot (UTC)
                <select
                  name="timeSlot"
                  onChange={updateField}
                  required
                  value={form.timeSlot}
                >
                  <option value="">Select a time slot</option>
                  {timeSlots.map((timeSlot) => (
                    <option key={timeSlot} value={timeSlot}>{timeSlot}</option>
                  ))}
                </select>
              </label>
              <div className="fee-summary">
                <span>Payable fee:</span>
                <strong>
                  {fee === null
                    ? "Select a consultation type"
                    : new Intl.NumberFormat("en-IN", {
                        style: "currency",
                        currency: "INR",
                        maximumFractionDigits: 0,
                      }).format(fee)}
                </strong>
                {form.consultationType === "video" && (
                  <small>
                    Video consultations are 80% of the doctor's base in-person consultation fee.
                  </small>
                )}
              </div>
              <FeedbackMessage>{error}</FeedbackMessage>
              <FeedbackMessage kind="success">{success}</FeedbackMessage>
              <button
                className="button button-primary"
                disabled={loading || !selectedDoctor || fee === null}
                type="submit"
              >
                {loading ? "Booking..." : "Book appointment"}
              </button>
            </form>
          )}
        </section>
      )}
    </main>
  );
}

export default BookAppointmentPage;
