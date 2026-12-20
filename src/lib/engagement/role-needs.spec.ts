import { describe, expect, it, mock } from "bun:test";
import type { Payload } from "payload";
import { missingTrainings } from "./role-needs";

const fakePayload = (awarded: number[]) => ({
  find: mock()
    .mockResolvedValueOnce({
      docs: [
        { id: 1, title: "Dishwasher", badge: "dishes" },
        { id: 2, title: "Tebi: the till", badge: "not-a-mark" },
      ],
    })
    .mockResolvedValueOnce({ docs: awarded.map((skill) => ({ skill })) }),
});

describe("missingTrainings", () => {
  it("returns the trainings the volunteer does not have", async () => {
    const payload = fakePayload([1]);
    const missing = await missingTrainings(
      payload as unknown as Payload,
      [1, 2, 2],
      42,
    );
    expect([...missing.values()]).toEqual([
      { id: 2, title: "Tebi: the till", badge: "star" },
    ]);
  });

  it("counts every one as missing when signed out", async () => {
    const payload = fakePayload([1]);
    const missing = await missingTrainings(
      payload as unknown as Payload,
      [1, 2],
    );
    expect([...missing.keys()]).toEqual([1, 2]);
    expect(payload.find).toHaveBeenCalledTimes(1);
  });

  it("asks nothing when the role needs nothing", async () => {
    const payload = fakePayload([]);
    const missing = await missingTrainings(payload as unknown as Payload, []);
    expect(missing.size).toBe(0);
    expect(payload.find).not.toHaveBeenCalled();
  });
});
