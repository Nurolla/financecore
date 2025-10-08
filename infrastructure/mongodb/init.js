// FinanceCore MongoDB Initialization Script
// This script sets up the MongoDB databases and collections for FinanceCore services

// Switch to admin database to create users
db = db.getSiblingDB('admin');

// Create service-specific users
db.createUser({
  user: 'notification_user',
  pwd: 'notification_password_123',
  roles: [
    {
      role: 'readWrite',
      db: 'notifications'
    }
  ]
});

db.createUser({
  user: 'audit_user',
  pwd: 'audit_password_123',
  roles: [
    {
      role: 'readWrite',
      db: 'audit'
    }
  ]
});

db.createUser({
  user: 'analytics_user',
  pwd: 'analytics_password_123',
  roles: [
    {
      role: 'readWrite',
      db: 'analytics'
    }
  ]
});

// Create notifications database and collections
db = db.getSiblingDB('notifications');

// Notifications collection
db.createCollection('notifications', {
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['userId', 'type', 'title', 'message', 'status', 'createdAt'],
      properties: {
        userId: {
          bsonType: 'string',
          description: 'User ID must be a string and is required'
        },
        type: {
          bsonType: 'string',
          enum: ['EMAIL', 'SMS', 'PUSH', 'IN_APP'],
          description: 'Type must be one of the enum values'
        },
        title: {
          bsonType: 'string',
          description: 'Title must be a string and is required'
        },
        message: {
          bsonType: 'string',
          description: 'Message must be a string and is required'
        },
        status: {
          bsonType: 'string',
          enum: ['PENDING', 'SENT', 'DELIVERED', 'READ', 'FAILED'],
          description: 'Status must be one of the enum values'
        },
        priority: {
          bsonType: 'string',
          enum: ['LOW', 'NORMAL', 'HIGH', 'URGENT'],
          description: 'Priority must be one of the enum values'
        },
        scheduledFor: {
          bsonType: 'date',
          description: 'Scheduled delivery time'
        },
        sentAt: {
          bsonType: 'date',
          description: 'Actual sent time'
        },
        readAt: {
          bsonType: 'date',
          description: 'Time when notification was read'
        },
        metadata: {
          bsonType: 'object',
          description: 'Additional metadata as object'
        },
        createdAt: {
          bsonType: 'date',
          description: 'Creation timestamp is required'
        },
        updatedAt: {
          bsonType: 'date',
          description: 'Update timestamp'
        }
      }
    }
  }
});

// Notification templates collection
db.createCollection('notification_templates', {
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['name', 'type', 'subject', 'body', 'active'],
      properties: {
        name: {
          bsonType: 'string',
          description: 'Template name must be a string'
        },
        type: {
          bsonType: 'string',
          enum: ['EMAIL', 'SMS', 'PUSH', 'IN_APP'],
          description: 'Type must be one of the enum values'
        },
        subject: {
          bsonType: 'string',
          description: 'Subject must be a string'
        },
        body: {
          bsonType: 'string',
          description: 'Body must be a string'
        },
        variables: {
          bsonType: 'array',
          description: 'Array of template variables'
        },
        active: {
          bsonType: 'bool',
          description: 'Active status must be boolean'
        }
      }
    }
  }
});

// Create indexes for notifications
db.notifications.createIndex({ userId: 1 });
db.notifications.createIndex({ type: 1 });
db.notifications.createIndex({ status: 1 });
db.notifications.createIndex({ createdAt: -1 });
db.notifications.createIndex({ scheduledFor: 1 });
db.notifications.createIndex({ userId: 1, status: 1 });
db.notifications.createIndex({ userId: 1, createdAt: -1 });

db.notification_templates.createIndex({ name: 1 }, { unique: true });
db.notification_templates.createIndex({ type: 1 });
db.notification_templates.createIndex({ active: 1 });

// Insert default notification templates
db.notification_templates.insertMany([
  {
    name: 'welcome_email',
    type: 'EMAIL',
    subject: 'Welcome to FinanceCore!',
    body: 'Dear {{firstName}},\n\nWelcome to FinanceCore! Your account has been created successfully.\n\nBest regards,\nThe FinanceCore Team',
    variables: ['firstName'],
    active: true,
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    name: 'transaction_alert',
    type: 'PUSH',
    subject: 'Transaction Alert',
    body: 'A transaction of {{amount}} {{currency}} has been {{action}} your account.',
    variables: ['amount', 'currency', 'action'],
    active: true,
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    name: 'login_notification',
    type: 'EMAIL',
    subject: 'New Login to Your Account',
    body: 'Dear {{firstName}},\n\nA new login was detected on your account from {{ipAddress}} at {{loginTime}}.\n\nIf this wasn\'t you, please contact support immediately.',
    variables: ['firstName', 'ipAddress', 'loginTime'],
    active: true,
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    name: 'password_reset',
    type: 'EMAIL',
    subject: 'Password Reset Request',
    body: 'Dear {{firstName}},\n\nYou requested a password reset. Click the link below to reset your password:\n{{resetLink}}\n\nThis link expires in 1 hour.',
    variables: ['firstName', 'resetLink'],
    active: true,
    createdAt: new Date(),
    updatedAt: new Date()
  }
]);

// Create audit database and collections
db = db.getSiblingDB('audit');

// Audit logs collection
db.createCollection('audit_logs', {
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['userId', 'action', 'resource', 'timestamp'],
      properties: {
        userId: {
          bsonType: 'string',
          description: 'User ID performing the action'
        },
        action: {
          bsonType: 'string',
          description: 'Action performed (CREATE, READ, UPDATE, DELETE)'
        },
        resource: {
          bsonType: 'string',
          description: 'Resource being acted upon'
        },
        resourceId: {
          bsonType: 'string',
          description: 'ID of the resource'
        },
        details: {
          bsonType: 'object',
          description: 'Additional details about the action'
        },
        ipAddress: {
          bsonType: 'string',
          description: 'IP address of the client'
        },
        userAgent: {
          bsonType: 'string',
          description: 'User agent string'
        },
        timestamp: {
          bsonType: 'date',
          description: 'Timestamp of the action'
        }
      }
    }
  }
});

// System events collection
db.createCollection('system_events', {
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['eventType', 'service', 'timestamp'],
      properties: {
        eventType: {
          bsonType: 'string',
          description: 'Type of system event'
        },
        service: {
          bsonType: 'string',
          description: 'Service that generated the event'
        },
        severity: {
          bsonType: 'string',
          enum: ['INFO', 'WARNING', 'ERROR', 'CRITICAL'],
          description: 'Event severity level'
        },
        message: {
          bsonType: 'string',
          description: 'Event message'
        },
        data: {
          bsonType: 'object',
          description: 'Additional event data'
        },
        timestamp: {
          bsonType: 'date',
          description: 'Event timestamp'
        }
      }
    }
  }
});

// Create indexes for audit collections
db.audit_logs.createIndex({ userId: 1 });
db.audit_logs.createIndex({ action: 1 });
db.audit_logs.createIndex({ resource: 1 });
db.audit_logs.createIndex({ timestamp: -1 });
db.audit_logs.createIndex({ userId: 1, timestamp: -1 });
db.audit_logs.createIndex({ resource: 1, resourceId: 1 });

db.system_events.createIndex({ eventType: 1 });
db.system_events.createIndex({ service: 1 });
db.system_events.createIndex({ severity: 1 });
db.system_events.createIndex({ timestamp: -1 });
db.system_events.createIndex({ service: 1, timestamp: -1 });

// Create analytics database and collections
db = db.getSiblingDB('analytics');

// User analytics collection
db.createCollection('user_analytics', {
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['userId', 'date', 'metrics'],
      properties: {
        userId: {
          bsonType: 'string',
          description: 'User ID'
        },
        date: {
          bsonType: 'date',
          description: 'Date of the analytics data'
        },
        metrics: {
          bsonType: 'object',
          description: 'User metrics for the day'
        }
      }
    }
  }
});

// Transaction analytics collection
db.createCollection('transaction_analytics', {
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['date', 'totalTransactions', 'totalAmount'],
      properties: {
        date: {
          bsonType: 'date',
          description: 'Date of the analytics data'
        },
        totalTransactions: {
          bsonType: 'int',
          description: 'Total number of transactions'
        },
        totalAmount: {
          bsonType: 'double',
          description: 'Total transaction amount'
        },
        averageAmount: {
          bsonType: 'double',
          description: 'Average transaction amount'
        },
        transactionsByType: {
          bsonType: 'object',
          description: 'Breakdown by transaction type'
        },
        transactionsByStatus: {
          bsonType: 'object',
          description: 'Breakdown by transaction status'
        }
      }
    }
  }
});

// Fraud detection results
db.createCollection('fraud_detections', {
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['transactionId', 'riskScore', 'status', 'timestamp'],
      properties: {
        transactionId: {
          bsonType: 'string',
          description: 'Transaction ID being analyzed'
        },
        riskScore: {
          bsonType: 'double',
          minimum: 0,
          maximum: 1,
          description: 'Risk score between 0 and 1'
        },
        status: {
          bsonType: 'string',
          enum: ['APPROVED', 'FLAGGED', 'BLOCKED'],
          description: 'Fraud detection status'
        },
        reasons: {
          bsonType: 'array',
          description: 'Reasons for the risk score'
        },
        modelVersion: {
          bsonType: 'string',
          description: 'Version of the fraud detection model'
        },
        timestamp: {
          bsonType: 'date',
          description: 'Analysis timestamp'
        }
      }
    }
  }
});

// Create indexes for analytics collections
db.user_analytics.createIndex({ userId: 1, date: -1 });
db.user_analytics.createIndex({ date: -1 });

db.transaction_analytics.createIndex({ date: -1 });

db.fraud_detections.createIndex({ transactionId: 1 });
db.fraud_detections.createIndex({ riskScore: -1 });
db.fraud_detections.createIndex({ status: 1 });
db.fraud_detections.createIndex({ timestamp: -1 });

// Insert sample data for development
if (db.getMongo().getDBNames().indexOf('financecore') !== -1) {
  // Switch to notifications and insert sample data
  db = db.getSiblingDB('notifications');
  
  // Insert sample notifications
  db.notifications.insertMany([
    {
      userId: 'sample-user-id-1',
      type: 'EMAIL',
      title: 'Welcome!',
      message: 'Welcome to FinanceCore!',
      status: 'SENT',
      priority: 'NORMAL',
      sentAt: new Date(),
      createdAt: new Date(),
      updatedAt: new Date()
    },
    {
      userId: 'sample-user-id-1',
      type: 'IN_APP',
      title: 'Transaction Complete',
      message: 'Your payment of $100.00 has been processed.',
      status: 'READ',
      priority: 'HIGH',
      sentAt: new Date(),
      readAt: new Date(),
      createdAt: new Date(),
      updatedAt: new Date()
    }
  ]);

  print('MongoDB initialization completed successfully!');
  print('Created databases: notifications, audit, analytics');
  print('Created collections with validators and indexes');
  print('Inserted sample templates and data');
}