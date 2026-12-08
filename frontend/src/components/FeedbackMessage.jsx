function FeedbackMessage({ kind = "error", children }) {
  if (!children) {
    return null;
  }

  return (
    <p className={`feedback feedback-${kind}`} role={kind === "error" ? "alert" : "status"}>
      {children}
    </p>
  );
}

export default FeedbackMessage;
