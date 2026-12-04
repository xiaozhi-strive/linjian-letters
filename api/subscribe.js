'use strict';

const nodemailer = require('nodemailer');
const { createSubscriptionHandler } = require('../lib/subscription.cjs');

module.exports = createSubscriptionHandler({ createTransport: options => nodemailer.createTransport(options) });
