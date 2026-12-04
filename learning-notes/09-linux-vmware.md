# Linux 虚拟机与 VMware 知识点

对应环境：VMware Workstation + RHEL 9.4（本机 2026-12-03 创建）。

---

## 1. 虚拟机的基本概念

| 概念 | 说明 |
|---|---|
| Host | 宿主机，这里是 Windows |
| Guest | 虚拟机里的操作系统，这里是 RHEL 9.4 |
| Hypervisor | 虚拟机监视器，VMware Workstation 属于 Type 2 |
| vCPU | 分配给虚拟机的 CPU 核心 |
| vRAM | 分配给虚拟机的内存 |
| vDisk | 虚拟磁盘文件，本机是 `.vmdk` |
| ISO | 安装镜像，本质是只读光盘镜像 |
| Snapshot | 快照，记录某一时刻的磁盘状态 |

**本项目配置**：2 vCPU / 4GB RAM / 40GB 磁盘 / NAT 网络 / RHEL 9.4 DVD ISO。

**为什么不是越大越好**：

- 宿主机只有 16GB 内存，给 VM 4GB 留出足够余量；
- 40GB 对 RHEL 9 GUI 安装足够，磁盘是稀疏文件，不会立即占满；
- vCPU 超过物理核心数反而会争抢。

---

## 2. 网络模式：NAT、桥接、仅主机

| 模式 | 特点 | 适用 |
|---|---|---|
| NAT | VM 通过宿主机上网，外部不能直接访问 VM | 默认开发/学习 |
| Bridged | VM 像局域网里一台独立机器 | 需要被局域网访问 |
| Host-only | 只能和宿主机通信 | 隔离实验 |

**本项目用 NAT**：能联网、能访问宿主机，VMware NAT Service 已在运行。

**坑**：

- NAT 下 VM 的 IP 通常是 `192.168.x.x`，不是宿主机 IP；
- 外部要访问 VM 服务，需要在 VMware 里做端口转发；
- 桥接模式可能受公司/校园网限制。

---

## 3. VMX 文件是什么

`.vmx` 是虚拟机的配置文件，本质是键值对文本：

```ini
guestOS = "rhel9-64"
memsize = "4096"
numvcpus = "2"
scsi0:0.fileName = "RHEL9-64.vmdk"
ide1:0.fileName = "...\rhel-9.4-x86_64-dvd.iso"
ethernet0.connectionType = "nat"
```

**为什么需要了解**：

- GUI 改不动或批量创建时，可以直接改 VMX；
- 迁移/排障时能看懂硬件配置；
- VM 关机状态下才能安全编辑。

**坑**：

- 不要在 VM 运行时手改 VMX；
- `.encoding` 要与文件实际编码一致；
- 路径写错会导致“找不到虚拟磁盘/ISO”；
- `.lck` 目录表示 VM 正被 VMware 占用。

---

## 4. `vmcli`：命令行创建虚拟机

VMware Workstation 自带 `vmcli.exe`，可以创建 VM：

```bat
vmcli.exe VM Create -n "RHEL9-64" -d "D:/VMs" -c rhel9-64
```

它会生成：

```text
RHEL9-64.vmx
RHEL9-64.vmdk
```

**为什么用它**：比 GUI 快、可脚本化、可复现。

**实际踩坑**：

- 把中文路径 `D:\07_虚拟机镜像\...` 传给 `vmcli` 时，
  出现“目标代码页无法映射 Unicode 字符”；
- 改用 ASCII 路径 `D:\VMs` 后创建成功；
- ISO 仍放在原中文目录，VMX 中以 UTF-8 路径引用，配置查询正常。

**经验**：工具对中文路径的兼容性不一致，虚拟机和脚本目录优先用纯英文路径。

---

## 5. 虚拟磁盘扩容

```bat
vmware-vdiskmanager.exe -x 40GB "D:\VMs\RHEL9-64\RHEL9-64.vmdk"
```

**注意**：

- `-x` 只能扩大，不能缩小；
- 扩容的是“虚拟磁盘”，VM 里的分区不会自动变大；
- 安装完系统后还需要在 guest 里扩分区/文件系统（`growpart`、`xfs_growfs`）；
- 扩容前必须关机。

---

## 6. RHEL 9 安装要点

1. 开机从 ISO 启动，选择 **Install Red Hat Enterprise Linux 9.4**。
2. 语言选中文/英文。
3. Installation Destination：选中 40GB 磁盘，自动分区即可。
4. Software Selection：
   - 服务器学习：**Server with GUI** 或 **Minimal Install**；
   - 想要桌面：选 GUI。
5. Network：NAT 网卡打开，主机名可设 `rhel9.local`。
6. Root 密码 + 创建一个普通用户（建议加入 `wheel` 组）。
7. 开始安装，完成后重启，拔出 ISO。

**RHEL 的订阅问题**：

- 安装介质本身可以离线安装；
- 但 `dnf` 更新/安装软件需要 Red Hat 订阅（Developer Subscription 免费注册）；
- 没有订阅时，系统能用，但软件源不可用；
- 学习环境也可以考虑 Rocky Linux / AlmaLinux（RHEL 兼容），本机已有 Rocky 9.8 ISO。

---

## 7. 安装后的常用检查

```bash
cat /etc/redhat-release
uname -r
ip addr
ping -c 3 8.8.8.8
sudo dnf repolist
```

VMware Tools：

```bash
sudo dnf install -y open-vm-tools open-vm-tools-desktop
sudo systemctl enable --now vmtoolsd
```

**坑**：

- 没装 `open-vm-tools` 时，分辨率/剪贴板/时间同步可能不正常；
- 先确认网络和订阅源可用，否则 `dnf` 会失败；
- 安装完成后先打快照，再折腾实验。

---

## 8. 本项目实际状态

- VM 名称：`RHEL 9.4 64-bit`
- 路径：`D:\VMs\RHEL9-64\RHEL9-64.vmx`
- ISO：`D:\07_虚拟机镜像\01_VMware_ISO\rhel-9.4-x86_64-dvd.iso`
- 配置：2 vCPU / 4GB / 40GB / NAT / ISO 已挂载
- 状态：已在 VMware 中打开，但**尚未开机安装系统**
- 原有 eNSP 虚拟机未改动

---

## 本篇自测

1. NAT 和桥接的区别是什么？为什么学习环境优先 NAT？
2. 为什么 `vmcli` 在中文路径下失败？怎么规避？
3. 虚拟磁盘扩到 40GB 后，RHEL 里为什么还要扩分区？
4. `.lck` 目录代表什么？为什么不能边运行边改 VMX？
5. RHEL 安装介质和订阅源分别解决什么问题？