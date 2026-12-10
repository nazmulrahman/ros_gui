import asyncio
import httpx
import shutil
from backend.api.app import app


def test_interface_lookup_and_validation():
    async def run():
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as client:
            if shutil.which("ros2"):
                catalog = await client.get("/api/v1/interfaces")
                assert catalog.status_code == 200
                assert "std_msgs/msg/String" in catalog.json()["interfaces"]
            invalid = await client.get("/api/v1/interface", params={"name": "../../etc/passwd"})
            assert invalid.status_code == 422
            missing = await client.get("/api/v1/interface", params={"name": "missing_pkg/msg/Nope"})
            assert missing.status_code == 200 and missing.json()["definition"] is None
            if not shutil.which("ros2"):
                return
            known = await client.get("/api/v1/interface", params={"name": "std_msgs/msg/String"})
            assert known.status_code == 200 and "string data" in known.json()["definition"]
    asyncio.run(run())
