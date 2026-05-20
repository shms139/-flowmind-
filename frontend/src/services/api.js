import axios from 'axios';

const http = axios.create({ baseURL: '/api', headers: { 'Content-Type': 'application/json' } });

export const flowAPI = {
  getAll  : ()        => http.get('/flows').then(r => r.data),
  getById : (id)      => http.get(`/flows/${id}`).then(r => r.data),
  create  : (data)    => http.post('/flows', data).then(r => r.data),
  update  : (id, data)=> http.put(`/flows/${id}`, data).then(r => r.data),
  remove  : (id)      => http.delete(`/flows/${id}`).then(r => r.data),
  run     : (id)      => http.post(`/flows/${id}/run`).then(r => r.data),
};

export const agentAPI = {
  chat    : (message, context, history) => http.post('/agent/chat', { message, context, history }).then(r => r.data),
  getTools: ()        => http.get('/agent/tools').then(r => r.data),
};

export const scheduleAPI = {
  getAll  : ()        => http.get('/schedule').then(r => r.data),
  create  : (data)    => http.post('/schedule', data).then(r => r.data),
  remove  : (id)      => http.delete(`/schedule/${id}`).then(r => r.data),
  toggle  : (id)      => http.patch(`/schedule/${id}/toggle`).then(r => r.data),
};

export const estimationAPI = {
  calcFPA      : (data) => http.post('/estimation/fpa',    data).then(r => r.data),
  calcUCP      : (data) => http.post('/estimation/ucp',    data).then(r => r.data),
  getMeta      : ()     => http.get('/estimation/meta').then(r => r.data),
  generateReport: (data) =>
    http.post('/estimation/report', data, { responseType: 'blob' }).then(r => r.data),
};

export default http;
