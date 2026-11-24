export class Product {
  constructor(row) {
    Object.assign(this, row);
    this.price = Number(row.price);
    this.stock = Number(row.stock);
  }
}

export class Order {
  constructor(row) {
    Object.assign(this, row);
    this.total = Number(row.total);
    this.subtotal = Number(row.subtotal);
    this.discount = Number(row.discount);
  }
}

export class MayaCheckout {
  constructor(row) {
    Object.assign(this, row);
  }
}
