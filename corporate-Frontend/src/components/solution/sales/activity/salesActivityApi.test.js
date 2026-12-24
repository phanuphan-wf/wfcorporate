import Axios from "axios";
import { getExhibitions, getBoothDefaults, getActivityHistory, saveActivity, updateActivity } from "./salesActivityApi";

jest.mock("axios", () => ({ __esModule: true, default: { get: jest.fn(), post: jest.fn(), put: jest.fn() } }));
afterEach(() => jest.resetAllMocks());

test("real exhibition and history endpoints use authenticated requests and server-side filtering", async () => {
  Axios.get.mockResolvedValueOnce({ data: [{ id: "I426", selectable: true }] });
  expect(await getExhibitions("token")).toEqual([{ id: "I426", selectable: true }]);
  Axios.get.mockResolvedValueOnce({ data: { rows: [], hasMore: true } });
  expect(await getActivityHistory("token", "123", "I426", 2)).toEqual({ rows: [], hasMore: true });
  expect(Axios.get).toHaveBeenLastCalledWith(expect.stringContaining("/api/salesActivity/history"), {
    headers: { Authorization: "Bearer token" }, params: { customerId: "123", exhibitionId: "I426", page: 2 }
  });
});

test("saved counts carry the requested customer ID and preserve zero", async () => {
  Axios.get.mockResolvedValue({ data: [{ exhibitionId: "I426", expected: 0, proposed: null }] });
  expect(await getBoothDefaults("token", "123")).toEqual([
    { exhibitionId: "I426", expected: 0, proposed: null, customer: { id: "123" } }
  ]);
  expect(Axios.get).toHaveBeenCalledWith(expect.stringContaining("/api/salesActivity/booths/123"),
    expect.objectContaining({ headers: { Authorization: "Bearer token" } }));
});

test("save only accepts confirmation matching the sent activity ID", async () => {
  const input = { activityId: "12345678-1234-4234-8234-123456789012", customerId: 123 };
  Axios.post.mockResolvedValueOnce({ data: { activityId: input.activityId } });
  await expect(saveActivity("token", input)).resolves.toEqual({ activityId: input.activityId });
  expect(Axios.post).toHaveBeenCalledWith(expect.stringContaining("/api/salesActivity"), input,
    expect.objectContaining({ headers: { Authorization: "Bearer token" } }));
  Axios.post.mockResolvedValueOnce({ data: {} });
  await expect(saveActivity("token", input)).rejects.toThrow("Invalid save response");
});

test("history update sends PUT for the existing activity ID and validates the confirmation", async () => {
  const payload = { activityId: "12345678-1234-4234-8234-123456789012", customerId: 123 };
  Axios.put.mockResolvedValueOnce({ data: { activityId: payload.activityId } });
  await expect(updateActivity("token", payload)).resolves.toEqual({ activityId: payload.activityId });
  expect(Axios.put).toHaveBeenCalledWith(expect.stringContaining("/api/salesActivity/" + payload.activityId), payload,
    expect.objectContaining({ headers: { Authorization: "Bearer token" } }));
  Axios.put.mockResolvedValueOnce({ data: {} });
  await expect(updateActivity("token", payload)).rejects.toThrow("Invalid update response");
});
