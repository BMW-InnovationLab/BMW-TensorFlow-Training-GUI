import uvicorn
from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from starlette.middleware.cors import CORSMiddleware
from starlette.middleware.trustedhost import TrustedHostMiddleware

from shared.helpers.browser_origin_middleware import BrowserOriginMiddleware, GUI_ORIGINS
from api.controllers import jobs_controller, infrastructure_controller, dataset_controller, models_controller, \
    tensorboard_controller

app = FastAPI(version='2.0', title='Docker SDK API',
              description="API for managing training containers")
app.mount("/models_services", StaticFiles(directory="/checkpoints/servable"), name="models_services")

# this API controls docker on the host, only accept requests coming from the GUI on this machine
app.add_middleware(BrowserOriginMiddleware)
app.add_middleware(TrustedHostMiddleware, allowed_hosts=["localhost", "127.0.0.1"])
app.add_middleware(
    CORSMiddleware,
    allow_origins=GUI_ORIGINS,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(
    jobs_controller.router,
    prefix="/jobs",
    tags=["jobs"],
    responses={404: {"description": "Not found"}},
)

app.include_router(
    infrastructure_controller.router,
    prefix="/infrastructure",
    tags=["infrastructure"],
    responses={404: {"description": "Not found"}},
)

app.include_router(
    dataset_controller.router,
    prefix="/dataset",
    tags=["dataset"],
    responses={404: {"description": "Not found"}},
)

app.include_router(
    models_controller.router,
    prefix="/models",
    tags=["models"],
    responses={404: {"description": "Not found"}},
)

app.include_router(
    tensorboard_controller.router,
    prefix="/tensorboard",
    tags=["tensorboard"],
    responses={404: {"description": "Not found"}},
)
