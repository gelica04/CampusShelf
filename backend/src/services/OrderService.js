import { OrderRepository } from "../repositories/OrderRepository.js";
import { CartRepository } from "../repositories/CartRepository.js";
const repo = new OrderRepository();
const cartRepo = new CartRepository();

export class OrderService {
  async checkout(user, input) {
    const result = await repo.checkout(user.id, input);
    await cartRepo.clear(user.id);
    return result;
  }
  async buyNow(user, { productId, quantity, ...input }) {
    return repo.checkout(user.id, { ...input, items: [{ productId, quantity }] });
  }
  async mine(userId) { return repo.mine(userId); }
  async get(userId, orderId) { return repo.getForUser(userId, orderId); }
  async all() { return repo.all(); }
  async status(id, status, adminId) { return repo.setStatus(id, status, adminId); }
}
