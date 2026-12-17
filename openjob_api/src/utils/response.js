const response = (res, statusCode, message, data = null) => {
  const statusPayload = {
    status: statusCode < 400 ? 'success' : 'fail',
    message,
  };

  if (data !== null) {
    statusPayload.data = data;
  }

  return res.status(statusCode).json(statusPayload);
};

export default response;