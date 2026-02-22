from fastapi import FastAPI, APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timedelta
import hashlib
import jwt
import secrets

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ.get('DB_NAME', 'toomtoon_db')]

# JWT Secret
JWT_SECRET = os.environ.get('JWT_SECRET', secrets.token_hex(32))
JWT_ALGORITHM = "HS256"

# Create the main app without a prefix
app = FastAPI(title="ToomToon API")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

security = HTTPBearer(auto_error=False)

# ==================== MODELS ====================

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    username: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class User(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: str
    username: str
    created_at: datetime = Field(default_factory=datetime.utcnow)
    subscription_type: Optional[str] = None
    subscription_end: Optional[datetime] = None

class UserResponse(BaseModel):
    id: str
    email: str
    username: str
    subscription_type: Optional[str] = None
    subscription_end: Optional[datetime] = None
    token: Optional[str] = None

class Episode(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    webtoon_id: str
    number: int
    title: str
    thumbnail: Optional[str] = None
    pages: List[str] = []  # List of image URLs/base64
    is_free: bool = False
    release_date: datetime = Field(default_factory=datetime.utcnow)
    views: int = 0

class EpisodeCreate(BaseModel):
    webtoon_id: str
    number: int
    title: str
    thumbnail: Optional[str] = None
    pages: List[str] = []
    is_free: bool = False

class Webtoon(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    author: str
    genre: str
    description: str
    cover_image: Optional[str] = None
    season: int = 1
    status: str = "ongoing"  # ongoing, completed
    diffusion_day: Optional[str] = None  # lundi, mardi, etc.
    created_at: datetime = Field(default_factory=datetime.utcnow)
    total_episodes: int = 0
    views: int = 0

class WebtoonCreate(BaseModel):
    title: str
    author: str
    genre: str
    description: str
    cover_image: Optional[str] = None
    season: int = 1
    status: str = "ongoing"
    diffusion_day: Optional[str] = None

class Subscription(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    plan: str  # 1_month, 3_months, 6_months, 12_months
    price: float
    start_date: datetime = Field(default_factory=datetime.utcnow)
    end_date: datetime
    status: str = "active"

class SubscriptionCreate(BaseModel):
    plan: str

class ReadingHistory(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    webtoon_id: str
    episode_id: str
    last_page: int = 0
    read_at: datetime = Field(default_factory=datetime.utcnow)

# ==================== HELPERS ====================

def hash_password(password: str) -> str:
    return hashlib.sha256(password.encode()).hexdigest()

def create_token(user_id: str, email: str) -> str:
    payload = {
        "user_id": user_id,
        "email": email,
        "exp": datetime.utcnow() + timedelta(days=30)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    if not credentials:
        return None
    try:
        payload = jwt.decode(credentials.credentials, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user = await db.users.find_one({"id": payload["user_id"]})
        if user:
            return User(**user)
    except:
        pass
    return None

# ==================== AUTH ROUTES ====================

@api_router.post("/auth/register", response_model=UserResponse)
async def register(user_data: UserCreate):
    # Check if email exists
    existing = await db.users.find_one({"email": user_data.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email déjà utilisé")
    
    # Create user
    user = User(
        email=user_data.email,
        username=user_data.username
    )
    user_dict = user.dict()
    user_dict["password_hash"] = hash_password(user_data.password)
    
    await db.users.insert_one(user_dict)
    
    token = create_token(user.id, user.email)
    return UserResponse(
        id=user.id,
        email=user.email,
        username=user.username,
        token=token
    )

@api_router.post("/auth/login", response_model=UserResponse)
async def login(credentials: UserLogin):
    user = await db.users.find_one({
        "email": credentials.email,
        "password_hash": hash_password(credentials.password)
    })
    if not user:
        raise HTTPException(status_code=401, detail="Email ou mot de passe incorrect")
    
    token = create_token(user["id"], user["email"])
    return UserResponse(
        id=user["id"],
        email=user["email"],
        username=user["username"],
        subscription_type=user.get("subscription_type"),
        subscription_end=user.get("subscription_end"),
        token=token
    )

@api_router.get("/auth/me", response_model=UserResponse)
async def get_me(current_user: User = Depends(get_current_user)):
    if not current_user:
        raise HTTPException(status_code=401, detail="Non authentifié")
    return UserResponse(
        id=current_user.id,
        email=current_user.email,
        username=current_user.username,
        subscription_type=current_user.subscription_type,
        subscription_end=current_user.subscription_end
    )

# ==================== WEBTOON ROUTES ====================

@api_router.get("/webtoons", response_model=List[Webtoon])
async def get_webtoons(
    genre: Optional[str] = None,
    status: Optional[str] = None,
    diffusion_day: Optional[str] = None,
    search: Optional[str] = None
):
    query = {}
    if genre:
        query["genre"] = genre
    if status:
        query["status"] = status
    if diffusion_day:
        query["diffusion_day"] = diffusion_day
    if search:
        query["$or"] = [
            {"title": {"$regex": search, "$options": "i"}},
            {"author": {"$regex": search, "$options": "i"}}
        ]
    
    webtoons = await db.webtoons.find(query).sort("created_at", -1).to_list(100)
    return [Webtoon(**w) for w in webtoons]

@api_router.get("/webtoons/featured", response_model=List[Webtoon])
async def get_featured_webtoons():
    webtoons = await db.webtoons.find({"status": "ongoing"}).sort("views", -1).limit(5).to_list(5)
    return [Webtoon(**w) for w in webtoons]

@api_router.get("/webtoons/{webtoon_id}", response_model=Webtoon)
async def get_webtoon(webtoon_id: str):
    webtoon = await db.webtoons.find_one({"id": webtoon_id})
    if not webtoon:
        raise HTTPException(status_code=404, detail="Webtoon non trouvé")
    return Webtoon(**webtoon)

@api_router.post("/webtoons", response_model=Webtoon)
async def create_webtoon(webtoon_data: WebtoonCreate):
    webtoon = Webtoon(**webtoon_data.dict())
    await db.webtoons.insert_one(webtoon.dict())
    return webtoon

@api_router.put("/webtoons/{webtoon_id}", response_model=Webtoon)
async def update_webtoon(webtoon_id: str, webtoon_data: WebtoonCreate):
    result = await db.webtoons.update_one(
        {"id": webtoon_id},
        {"$set": webtoon_data.dict()}
    )
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Webtoon non trouvé")
    webtoon = await db.webtoons.find_one({"id": webtoon_id})
    return Webtoon(**webtoon)

# ==================== EPISODE ROUTES ====================

@api_router.get("/webtoons/{webtoon_id}/episodes", response_model=List[Episode])
async def get_episodes(webtoon_id: str):
    episodes = await db.episodes.find({"webtoon_id": webtoon_id}).sort("number", 1).to_list(100)
    return [Episode(**e) for e in episodes]

@api_router.get("/episodes/recent", response_model=List[dict])
async def get_recent_episodes():
    episodes = await db.episodes.find().sort("release_date", -1).limit(10).to_list(10)
    result = []
    for ep in episodes:
        webtoon = await db.webtoons.find_one({"id": ep["webtoon_id"]})
        if webtoon:
            result.append({
                **Episode(**ep).dict(),
                "webtoon_title": webtoon["title"],
                "webtoon_cover": webtoon.get("cover_image")
            })
    return result

@api_router.get("/episodes/{episode_id}")
async def get_episode(
    episode_id: str,
    current_user: User = Depends(get_current_user)
):
    episode = await db.episodes.find_one({"id": episode_id})
    if not episode:
        raise HTTPException(status_code=404, detail="Episode non trouvé")
    
    ep = Episode(**episode)
    
    # Check if user can access this episode
    if not ep.is_free:
        if not current_user:
            raise HTTPException(status_code=401, detail="Connectez-vous pour accéder à cet épisode")
        if not current_user.subscription_type or (current_user.subscription_end and current_user.subscription_end < datetime.utcnow()):
            raise HTTPException(status_code=403, detail="Abonnement requis pour cet épisode")
    
    # Increment views
    await db.episodes.update_one({"id": episode_id}, {"$inc": {"views": 1}})
    
    return ep

@api_router.post("/episodes", response_model=Episode)
async def create_episode(episode_data: EpisodeCreate):
    episode = Episode(**episode_data.dict())
    await db.episodes.insert_one(episode.dict())
    
    # Update webtoon total episodes
    await db.webtoons.update_one(
        {"id": episode_data.webtoon_id},
        {"$inc": {"total_episodes": 1}}
    )
    return episode

# ==================== GENRE ROUTES ====================

@api_router.get("/genres")
async def get_genres():
    genres = await db.webtoons.distinct("genre")
    return genres

# ==================== SUBSCRIPTION ROUTES (MOCK) ====================

SUBSCRIPTION_PLANS = {
    "1_month": {"price": 3.0, "days": 30, "label": "1 Mois"},
    "3_months": {"price": 6.0, "days": 90, "label": "3 Mois"},
    "6_months": {"price": 9.0, "days": 180, "label": "6 Mois"},
    "12_months": {"price": 12.0, "days": 365, "label": "12 Mois"}
}

@api_router.get("/subscriptions/plans")
async def get_subscription_plans():
    return SUBSCRIPTION_PLANS

@api_router.post("/subscriptions/subscribe")
async def subscribe(
    sub_data: SubscriptionCreate,
    current_user: User = Depends(get_current_user)
):
    if not current_user:
        raise HTTPException(status_code=401, detail="Non authentifié")
    
    if sub_data.plan not in SUBSCRIPTION_PLANS:
        raise HTTPException(status_code=400, detail="Plan invalide")
    
    plan = SUBSCRIPTION_PLANS[sub_data.plan]
    end_date = datetime.utcnow() + timedelta(days=plan["days"])
    
    subscription = Subscription(
        user_id=current_user.id,
        plan=sub_data.plan,
        price=plan["price"],
        end_date=end_date
    )
    
    await db.subscriptions.insert_one(subscription.dict())
    
    # Update user subscription
    await db.users.update_one(
        {"id": current_user.id},
        {"$set": {
            "subscription_type": sub_data.plan,
            "subscription_end": end_date
        }}
    )
    
    return {
        "success": True,
        "message": f"Abonnement {plan['label']} activé avec succès!",
        "subscription": subscription.dict()
    }

# ==================== READING HISTORY ====================

@api_router.post("/history")
async def save_reading_progress(
    webtoon_id: str,
    episode_id: str,
    page: int,
    current_user: User = Depends(get_current_user)
):
    if not current_user:
        raise HTTPException(status_code=401, detail="Non authentifié")
    
    existing = await db.reading_history.find_one({
        "user_id": current_user.id,
        "webtoon_id": webtoon_id,
        "episode_id": episode_id
    })
    
    if existing:
        await db.reading_history.update_one(
            {"id": existing["id"]},
            {"$set": {"last_page": page, "read_at": datetime.utcnow()}}
        )
    else:
        history = ReadingHistory(
            user_id=current_user.id,
            webtoon_id=webtoon_id,
            episode_id=episode_id,
            last_page=page
        )
        await db.reading_history.insert_one(history.dict())
    
    return {"success": True}

@api_router.get("/history")
async def get_reading_history(current_user: User = Depends(get_current_user)):
    if not current_user:
        raise HTTPException(status_code=401, detail="Non authentifié")
    
    history = await db.reading_history.find({"user_id": current_user.id}).sort("read_at", -1).to_list(50)
    result = []
    for h in history:
        webtoon = await db.webtoons.find_one({"id": h["webtoon_id"]})
        episode = await db.episodes.find_one({"id": h["episode_id"]})
        if webtoon and episode:
            result.append({
                **h,
                "webtoon_title": webtoon["title"],
                "webtoon_cover": webtoon.get("cover_image"),
                "episode_title": episode["title"],
                "episode_number": episode["number"]
            })
    return result

# ==================== CALENDAR/SCHEDULE ====================

@api_router.get("/schedule")
async def get_schedule():
    days = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"]
    schedule = {}
    for day in days:
        webtoons = await db.webtoons.find({"diffusion_day": day, "status": "ongoing"}).to_list(10)
        schedule[day] = [Webtoon(**w).dict() for w in webtoons]
    return schedule

# ==================== SEED DATA ====================

@api_router.post("/seed")
async def seed_database():
    """Seed the database with demo data"""
    
    # Clear existing data
    await db.webtoons.delete_many({})
    await db.episodes.delete_many({})
    
    # Demo webtoons
    demo_webtoons = [
        {
            "title": "Le Royaume de Kush",
            "author": "Amara Diallo",
            "genre": "Action",
            "description": "Une épopée africaine dans l'ancien royaume de Kush. Suivez Makeda dans sa quête pour sauver son peuple.",
            "season": 1,
            "status": "ongoing",
            "diffusion_day": "lundi",
            "views": 15420
        },
        {
            "title": "Lagos Dreams",
            "author": "Chidi Okonkwo",
            "genre": "Romance",
            "description": "Adaeze, une jeune designer de Lagos, navigue entre amour, ambition et traditions familiales.",
            "season": 1,
            "status": "ongoing",
            "diffusion_day": "mardi",
            "views": 12300
        },
        {
            "title": "Les Gardiens du Sahel",
            "author": "Moussa Traoré",
            "genre": "Fantastique",
            "description": "Dans un Sahel mystique, des jeunes héros découvrent leurs pouvoirs ancestraux pour combattre les forces obscures.",
            "season": 2,
            "status": "ongoing",
            "diffusion_day": "mercredi",
            "views": 18750
        },
        {
            "title": "Kinshasa Beat",
            "author": "Fela Mbemba",
            "genre": "Musique",
            "description": "L'histoire de Yves, un jeune musicien de Kinshasa qui rêve de conquérir le monde avec sa rumba moderne.",
            "season": 1,
            "status": "ongoing",
            "diffusion_day": "jeudi",
            "views": 9800
        },
        {
            "title": "L'Oracle de Tombouctou",
            "author": "Fatou Keita",
            "genre": "Mystère",
            "description": "Aminata découvre d'anciens manuscrits qui révèlent des secrets millénaires. Un thriller historique captivant.",
            "season": 1,
            "status": "ongoing",
            "diffusion_day": "vendredi",
            "views": 14200
        },
        {
            "title": "Safari Spatial",
            "author": "Kwame Asante",
            "genre": "Science-Fiction",
            "description": "En 2150, l'Afrique mène l'exploration spatiale. L'équipage du vaisseau Ubuntu explore de nouveaux mondes.",
            "season": 1,
            "status": "ongoing",
            "diffusion_day": "samedi",
            "views": 11500
        },
        {
            "title": "Masques et Merveilles",
            "author": "Ngozi Adichie",
            "genre": "Comédie",
            "description": "Les aventures hilarantes de Kofi, un fabricant de masques traditionnels dans le Ghana moderne.",
            "season": 1,
            "status": "completed",
            "diffusion_day": None,
            "views": 8900
        },
        {
            "title": "Le Secret des Ancêtres",
            "author": "Mamadou Sow",
            "genre": "Horreur",
            "description": "Dans un village sénégalais, d'étranges événements réveillent des légendes oubliées.",
            "season": 1,
            "status": "ongoing",
            "diffusion_day": "dimanche",
            "views": 7600
        }
    ]
    
    created_webtoons = []
    for w_data in demo_webtoons:
        webtoon = Webtoon(**w_data)
        await db.webtoons.insert_one(webtoon.dict())
        created_webtoons.append(webtoon)
    
    # Create episodes for each webtoon
    for webtoon in created_webtoons:
        num_episodes = 8  # 8 episodes per webtoon
        for i in range(1, num_episodes + 1):
            episode = Episode(
                webtoon_id=webtoon.id,
                number=i,
                title=f"Épisode {i}",
                is_free=(i <= 4),  # First 4 episodes are free
                release_date=datetime.utcnow() - timedelta(days=(num_episodes - i) * 3),
                views=int(webtoon.views / num_episodes * (num_episodes - i + 1))
            )
            await db.episodes.insert_one(episode.dict())
        
        # Update total episodes
        await db.webtoons.update_one(
            {"id": webtoon.id},
            {"$set": {"total_episodes": num_episodes}}
        )
    
    return {"success": True, "message": "Base de données initialisée avec les données de démonstration"}

# ==================== HEALTH CHECK ====================

@api_router.get("/")
async def root():
    return {"message": "ToomToon API", "status": "running"}

@api_router.get("/health")
async def health_check():
    return {"status": "healthy", "timestamp": datetime.utcnow().isoformat()}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
