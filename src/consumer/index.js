import 'dotenv/config';
import amqp from 'amqplib';
import NotificationService from '../services/NotificationService.js';

const startConsumer = async () => {
  const queue = process.env.RABBITMQ_QUEUE
    || 'application_notifications';

  await NotificationService.verify();

  console.log('SMTP connected successfully');

  const connection = await amqp.connect({
    protocol: 'amqp',
    hostname: process.env.RABBITMQ_HOST || '127.0.0.1',
    port: Number(process.env.RABBITMQ_PORT || 5672),
    username: process.env.RABBITMQ_USER,
    password: process.env.RABBITMQ_PASSWORD,
  });

  connection.on('error', (error) => {
    console.error('RabbitMQ error:', error.message);
  });

  connection.on('close', () => {
    console.error('RabbitMQ connection closed');
    process.exit(1);
  });

  const channel = await connection.createChannel();

  await channel.assertQueue(queue, {
    durable: true,
  });

  await channel.prefetch(1);

  console.log(`Consumer listening on queue: ${queue}`);

  await channel.consume(queue, async (message) => {
    if (!message) return;

    try {
      const payload = JSON.parse(
        message.content.toString(),
      );

      if (
        typeof payload.application_id !== 'string'
        || !payload.application_id
      ) {
        throw new Error('Invalid application_id');
      }

      await NotificationService.sendApplicationNotification(
        payload.application_id,
      );

      channel.ack(message);
    } catch (error) {
      console.error('Notification failed:', error.message);

      channel.nack(message, false, false);
    }
  }, {
    noAck: false,
  });
};

startConsumer().catch((error) => {
  console.error('Consumer startup failed:', error.message);
  process.exit(1);
});


