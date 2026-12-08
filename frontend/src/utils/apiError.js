function apiErrorMessage(error) {
  return error.response?.data?.message || error.message || "Something went wrong.";
}

export default apiErrorMessage;
