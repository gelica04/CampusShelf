export class CheckoutFacade {
  constructor(orderService, mayaPaymentService) {
    this.orderService = orderService;
    this.mayaPaymentService = mayaPaymentService;
  }

  async createOrderAndPayment(user, input) {
    const order = await this.orderService.checkout(user, input);
    const checkout = await this.mayaPaymentService.createCheckout(order);
    return { order, checkout };
  }
}
