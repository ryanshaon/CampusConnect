import mongoose from 'mongoose';

const ClubSchema = new mongoose.Schema({
  name: { 
    type: String, 
    required: true,
    trim: true,
    unique: true
  },
  description: { 
    type: String, 
    required: true 
  },
  founder: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User',
    default: null // make optional so clubs can be created without auth/founder
  },
  admins: [{ 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User' 
  }],
  category: { 
    type: String, 
    required: true 
  },
  members: [{
    user: { 
      type: mongoose.Schema.Types.ObjectId, 
      ref: 'User' 
    },
    role: { 
      type: String, 
      enum: ['member', 'moderator', 'admin'], 
      default: 'member' 
    },
    joinedAt: { 
      type: Date, 
      default: Date.now 
    }
  }],
  events: [{ 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Event' 
  }],
  image: { 
    type: String 
  },
  coverImage: { 
    type: String 
  },
  tags: [String],
  isPrivate: { 
    type: Boolean, 
    default: false 
  },
  maxMembers: { 
    type: Number,
    min: 1
  },
}, { 
  timestamps: true // Automatically manage createdAt and updatedAt fields
});

export default mongoose.model('Club', ClubSchema);

