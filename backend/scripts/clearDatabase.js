const mongoose = require('mongoose');
require('dotenv').config();

const clearDatabase = async () => {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/finance-tracker', {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    console.log('✅ Connected to MongoDB');

    // Get all collections
    const collections = mongoose.connection.db.collections();

    // Clear all collections
    for (let collection of await collections) {
      await collection.deleteMany({});
      console.log(`🗑️  Cleared collection: ${collection.collectionName}`);
    }

    console.log('✅ Database cleared successfully!');
    console.log('🔄 You can now register a new account');
    
  } catch (error) {
    console.error('❌ Error clearing database:', error);
  } finally {
    await mongoose.disconnect();
    console.log('🔌 Disconnected from MongoDB');
    process.exit(0);
  }
};

clearDatabase();