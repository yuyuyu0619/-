# FastAPI 知识点

对应代码：`backend/app/`，入口 `app/main.py`。

---

## 1. 应用入口与 ASGI

**是什么**：FastAPI 是一个 ASGI Web 框架；`uvicorn` 是 ASGI 服务器。
`app = FastAPI(...)` 创建应用对象，服务器启动时导入它。

**本项目**：

```python
# app/main.py
app = FastAPI(title=settings.app_name, version="0.1.0")
```

```bash
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

**为什么**：`uvicorn` 只负责网络与进程，路由、校验、文档由 FastAPI 完成。

**坑**：

- `--reload` 只用于开发；生产环境应关闭并使用多 worker。
- 从错误目录启动会报 `Could not import module "app.main"`。

---

## 2. 路由分层与版本前缀

**是什么**：`APIRouter` 把一组接口组织在一起，最后由根应用统一挂载。

**本项目**：

```python
# app/api/v1/endpoints/health.py
router = APIRouter(tags=["health"])

@router.get("/health", ...)
def health_check(): ...
```

```python
# app/api/v1/router.py
api_router = APIRouter()
api_router.include_router(health.router)
```

```python
# app/main.py
app.include_router(api_router, prefix=settings.api_v1_prefix)
```

最终 URL：`/api/v1/health`。

**为什么**：

- URL 里带版本，未来可以并存 `/api/v2`；
- 端点文件只关心自己的路由，不关心全局前缀；
- 新增业务时只改 `router.py`，不改入口。

**坑**：

- 前缀重复拼接会得到 `/api/v1/api/v1/health`；
- 路由函数不要承担业务逻辑，否则测试和复用都困难。

---

## 3. 统一响应信封与泛型

**是什么**：所有成功响应都包成 `{ code, message, data }`。

**本项目**：

```python
class ApiResponse(BaseModel, Generic[T]):
    code: int = 200
    message: str = "success"
    data: T | None = None

def success(data: T, message: str = "success", code: int = 200) -> ApiResponse[T]:
    return ApiResponse(code=code, message=message, data=data)
```

```python
@router.get("/health", response_model=ApiResponse[HealthData])
def health_check() -> ApiResponse[HealthData]:
    return success(HealthData(status="healthy"), "SpeakUp backend is running")
```

**为什么**：

- 前端只需处理一种结构；
- `response_model` 会生成 OpenAPI Schema，并过滤多余字段；
- 泛型让 `data` 在不同接口里有明确类型。

**坑**：

- `response_model` 不是“返回类型声明”的替代品，二者最好一致；
- 声明了 `response_model` 后，返回对象里未声明的字段会被丢弃；
- `data` 可能为 `null`，前端必须判空。

---

## 4. CORS 中间件

**是什么**：浏览器同源策略会阻止 `5173 → 8000` 的跨域请求；
CORS 响应头告诉浏览器“这个来源可以访问”。

**本项目**：

```python
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"] if allow_all else settings.cors_origin_list,
    allow_credentials=not allow_all,
    allow_methods=["*"],
    allow_headers=["*"],
)
```

**验证**：

```bash
curl -s -D - -o /dev/null \
  -H "Origin: http://127.0.0.1:5173" \
  http://127.0.0.1:8000/api/v1/health
# access-control-allow-origin: http://127.0.0.1:5173
```

**为什么**：

- 开发前端是 5173，后端是 8000，必须放行；
- 生产的来源通常由网关或环境变量配置。

**坑**：

- `allow_origins=["*"]` 与 `allow_credentials=True` 不能同时使用，浏览器会拒绝；
- CORS 是浏览器行为，curl/Postman 不受限制；
- 开发时用 Vite 代理可以绕开跨域，但后端仍应正确配置 CORS。

---

## 5. 统一异常处理

**是什么**：把业务异常、校验异常、HTTP 异常、未知异常统一转成同一信封。

**本项目**：`app/core/exception_handlers.py`

| 异常 | 状态码 |
|---|---|
| `AppException` | 自定义，默认 400 |
| `RequestValidationError` | 422 |
| `StarletteHTTPException` | 原状态码（如 404） |
| `Exception` | 500 |

**为什么**：

- 前端不用为每种错误写不同解析逻辑；
- 404、422、业务错误都能得到 `{ code, message, data }`；
- 未知异常只返回通用信息，堆栈写日志。

**坑**：

- `HTTPException` 要捕获 Starlette 的版本，FastAPI 的版本是它的子类；
- 未捕获异常处理里不要把堆栈返回给用户；
- 自定义异常要同时决定 `code` 和 HTTP 状态码，两者可以不同（业务码 vs 传输码）。

**自测**：

1. 为什么 404 也要包成统一信封？
2. `AppException` 的 `code` 和 `status_code` 为什么分开？

---

## 6. 请求校验与 422

**是什么**：FastAPI 根据函数参数和 Pydantic 模型自动校验请求；
失败时抛 `RequestValidationError`。

**本项目**：健康检查没有入参，所以这个分支目前只由统一处理器兜底。
未来新增接口时：

```python
class LoginRequest(BaseModel):
    email: str
    password: str

@router.post("/login")
def login(payload: LoginRequest): ...
```

**为什么**：校验发生在业务之前，减少手写 `if not ...`。

**坑**：

- 422 的 `errors()` 里可能包含不可直接 JSON 序列化的对象，
  所以本项目用了 `jsonable_encoder`；
- 不要在校验层做数据库查询。

---

## 7. TestClient 与测试

**是什么**：`fastapi.testclient.TestClient` 用 ASGI 直接调用应用，不需要真启动端口。

**本项目**：

```python
client = TestClient(app)

def test_health_returns_expected_envelope():
    response = client.get("/api/v1/health")
    assert response.status_code == 200
    assert response.json() == {...}
```

**为什么**：

- 测试快，不受端口/进程影响；
- 可以精确断言 JSON 结构；
- 能覆盖 404 统一错误。

**坑**：

- TestClient 仍会导入整个应用，配置错误会在这里暴露；
- 当前版本有一条 `httpx` 弃用警告，不影响结果；
- 测试数据库连接需要真实 MySQL，属于集成测试。

---

## 8. 自动文档

- Swagger UI：`/docs`
- OpenAPI JSON：`/openapi.json`

`summary`、`response_model`、Pydantic 字段描述都会出现在文档里。

**坑**：文档默认在开发环境开放；生产可按需关闭或加鉴权。

---

## 9. 同步函数 vs 异步函数

**是什么**：`def` 路由由 FastAPI 放到线程池执行；`async def` 在事件循环执行。

**本项目**：健康检查是同步 `def`，因为它是纯内存操作，没有 I/O。

**为什么**：

- 同步阻塞 I/O 放线程池，避免卡住事件循环；
- 异步适合高并发 I/O，但要求整条链路使用异步驱动。

**坑**：

- 在 `async def` 里调用同步阻塞库（如普通 PyMySQL）会阻塞事件循环；
- 当前 SQLAlchemy 使用同步驱动，后续若改异步要整体切换。

---

## 本篇自测汇总

1. 一个请求从 `uvicorn` 到 `health_check()` 经过哪些层？
2. 为什么 `response_model` 能过滤字段？
3. CORS 的 `allow_credentials` 和 `*` 为什么冲突？
4. 422、404、500 在本项目中分别由谁处理？
5. 什么时候应该用 `async def`，什么时候用 `def`？