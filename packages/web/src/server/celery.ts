/**
 * @file celery.ts
 * @description This file initializes and configures the Celery client.
 * It connects to the Redis instance specified in the environment variables
 * and provides a singleton client for the application to use for sending tasks.
 */
// eslint-disable-next-line @typescript-eslint/no-require-imports
const celeryNode = require("celery-node");
import { env } from "~/env";

// Create a new Celery client instance
const celery = celeryNode.createClient(
  env.REDIS_URL, // Broker URL
  env.REDIS_URL  // Result backend URL
);

export default celery;