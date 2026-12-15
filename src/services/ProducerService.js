import amqp from 'amqplib';

class ProducerService {
  constructor() {
    this._connection = null;
    this._channel = null;
    this._queue = process.env.RABBITMQ_QUEUE
      || 'application_notifications';
  }

  async connect() {
    this._connection = await amqp.connect({
      protocol: 'amqp',
      hostname: process.env.RABBITMQ_HOST || '127.0.0.1',
      port: Number(process.env.RABBITMQ_PORT || 5672),
      username: process.env.RABBITMQ_USER,
      password: process.env.RABBITMQ_PASSWORD,
    });

    this._connection.on('error', (error) => {
      console.error('RabbitMQ connection error:', error.message);
    });

    this._connection.on('close', () => {
      this._channel = null;
    });

    this._channel = await this._connection.createConfirmChannel();

    await this._channel.assertQueue(this._queue, {
      durable: true,
    });
  }

  async sendApplicationNotification(applicationId) {
    if (!this._channel) {
      throw new Error('RabbitMQ channel unavailable');
    }

    const message = JSON.stringify({
      application_id: applicationId,
    });

    this._channel.sendToQueue(
      this._queue,
      Buffer.from(message),
      {
        persistent: true,
        contentType: 'application/json',
      },
    );

    await this._channel.waitForConfirms();
  }
}

export default new ProducerService();
