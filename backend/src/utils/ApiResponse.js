/**
 * Uniform success envelope for every API response.
 * Controllers return `res.status(...).json(new ApiResponse(...))`.
 */
export class ApiResponse {
  constructor(statusCode, data = null, message = 'Success') {
    this.statusCode = statusCode;
    this.success = statusCode < 400;
    this.message = message;
    this.data = data;
  }
}

export default ApiResponse;
