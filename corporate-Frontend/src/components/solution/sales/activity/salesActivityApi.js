import Axios from "axios";

const base = () => process.env.REACT_APP_API_URI + "/api/salesActivity";
const config = (bearer, params) => ({ headers: { Authorization: "Bearer " + bearer }, params });

export const getExhibitions = async bearer => {
  const { data } = await Axios.get(base() + "/exhibitions", config(bearer));
  if (!Array.isArray(data)) throw new Error("Invalid Exhibition response");
  return data;
};
export const getBoothDefaults = async (bearer, customerId) => {
  const { data } = await Axios.get(base() + "/booths/" + encodeURIComponent(customerId), config(bearer));
  if (!Array.isArray(data)) throw new Error("Invalid booth response");
  return data.map(row => ({ ...row, customer: { id: customerId } }));
};
export const getActivityHistory = async (bearer, customerId, exhibitionId, page) => {
  const { data } = await Axios.get(base() + "/history", config(bearer, { customerId, exhibitionId, page }));
  if (!Array.isArray(data?.rows)) throw new Error("Invalid history response");
  return data;
};
export const saveActivity = async (bearer, payload) => {
  const { data } = await Axios.post(base(), payload, config(bearer));
  if (data?.activityId?.toLowerCase() !== payload.activityId.toLowerCase()) throw new Error("Invalid save response");
  return data;
};
export const updateActivity = async (bearer, payload) => {
  const { data } = await Axios.put(base() + "/" + encodeURIComponent(payload.activityId), payload, config(bearer));
  if (data?.activityId?.toLowerCase() !== payload.activityId.toLowerCase()) throw new Error("Invalid update response");
  return data;
};
