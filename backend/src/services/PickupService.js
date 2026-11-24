import { PickupRepository } from "../repositories/PickupRepository.js";
const repo = new PickupRepository();
export class PickupService {
  async slots() { return repo.list(); }
  async reserve(userId, slotId) { return repo.reserve(userId, slotId); }
}
