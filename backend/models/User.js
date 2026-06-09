import mongoose from 'mongoose';

const UserSchema = new mongoose.Schema({
  name: { 
    type: String, 
    required: true,
    trim: true 
  },
  email: { 
    type: String, 
    required: true, 
    unique: true,
    trim: true,
    lowercase: true,
  },
  password: { 
    type: String, 
    required: true,
    // Note: Password hashing should be done before saving (e.g., in a pre-save hook)
  },
  role: { 
    type: String, 
    enum: ['user', 'organizer', 'admin'], 
    default: 'user' 
  },
  avatar: { 
    type: String,
    default: 'https://placehold.co/150x150/805ad5/ffffff?text=U' // Placeholder avatar
  },
  bio: { 
    type: String,
    default: '' 
  },
  // References to other collections
  eventsJoined: [{ 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Event' 
  }],
  clubsJoined: [{ 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Club' 
  }],
  eventsHosted: [{ 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Event' 
  }],
  clubsHosted: [{ 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Club' 
  }],
  createdAt: { 
    type: Date, 
    default: Date.now 
  }
}, { timestamps: true }); // Add timestamps for automatic updatedAt field

export default mongoose.model('User', UserSchema);
