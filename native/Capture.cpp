#include <windows.h>
#include <d3d11.h>
#include <winrt/Windows.Foundation.h>
#include <winrt/Windows.Graphics.Capture.h>
#include <winrt/Windows.Graphics.DirectX.Direct3D11.h>
#include <windows.graphics.capture.interop.h>
#include <windows.graphics.directx.direct3d11.interop.h>
using namespace winrt;
using namespace winrt::Windows::Graphics::Capture;
using namespace winrt::Windows::Graphics::DirectX;
using namespace winrt::Windows::Graphics::DirectX::Direct3D11;

// Capture one Studio window. Copy just the selected chat rectangle back to the CPU.
struct Reader {
    HWND window{};
    com_ptr<ID3D11Device> device;
    com_ptr<ID3D11DeviceContext> context;
    Direct3D11CaptureFramePool pool{nullptr};
    GraphicsCaptureSession session{nullptr};
    GraphicsCaptureItem item{nullptr};
    com_ptr<ID3D11Texture2D> staging;
    int w=0,h=0;
    void close(){
        if(session)session.Close();
        if(pool)pool.Close();
        session=nullptr;pool=nullptr;item=nullptr;window=nullptr;
    }
    void open(HWND hwnd){
        close();
        if(!device){
            check_hresult(D3D11CreateDevice(nullptr,D3D_DRIVER_TYPE_HARDWARE,nullptr,
                D3D11_CREATE_DEVICE_BGRA_SUPPORT,nullptr,0,D3D11_SDK_VERSION,device.put(),nullptr,context.put()));
        }
        auto factory=get_activation_factory<GraphicsCaptureItem,IGraphicsCaptureItemInterop>();
        check_hresult(factory->CreateForWindow(hwnd,guid_of<GraphicsCaptureItem>(),put_abi(item)));
        com_ptr<::IInspectable> d;
        check_hresult(CreateDirect3D11DeviceFromDXGIDevice(device.as<IDXGIDevice>().get(),d.put()));
        pool=Direct3D11CaptureFramePool::CreateFreeThreaded(d.as<IDirect3DDevice>(),DirectXPixelFormat::B8G8R8A8UIntNormalized,2,item.Size());
        session=pool.CreateCaptureSession(item);
        session.IsCursorCaptureEnabled(false);
        session.StartCapture();
        window=hwnd;
    }
    int read(HWND hwnd,double left,double top,int width,int height,void* dst){
        if(!IsWindow(hwnd)||IsIconic(hwnd)){close();return -2;}
        if(window!=hwnd)open(hwnd);
        auto frame=pool.TryGetNextFrame();
        for(int i=0;!frame&&i<25;i++){Sleep(12);frame=pool.TryGetNextFrame();}
        if(!frame)return 0;
        if(auto newer=pool.TryGetNextFrame())frame=newer;
        auto size=frame.ContentSize();
        if(size.Width!=item.Size().Width||size.Height!=item.Size().Height){close();return 0;}
        auto access=frame.Surface().as<::Windows::Graphics::DirectX::Direct3D11::IDirect3DDxgiInterfaceAccess>();
        com_ptr<ID3D11Texture2D> texture;
        check_hresult(access->GetInterface(__uuidof(ID3D11Texture2D),texture.put_void()));
        D3D11_TEXTURE2D_DESC desc{};texture->GetDesc(&desc);
        UINT x=(UINT)(left*size.Width/100), y=(UINT)(top*size.Height/100);
        if(x+width>desc.Width||y+height>desc.Height||width<=0||height<=0){close();return -3;}
        if(!staging||width!=w||height!=h){
            desc.Width=width;desc.Height=height;desc.Usage=D3D11_USAGE_STAGING;
            desc.CPUAccessFlags=D3D11_CPU_ACCESS_READ;desc.BindFlags=0;desc.MiscFlags=0;
            staging=nullptr;
            check_hresult(device->CreateTexture2D(&desc,nullptr,staging.put()));
            w=width;h=height;
        }
        D3D11_BOX rect{x,y,0,x+(UINT)width,y+(UINT)height,1};
        context->CopySubresourceRegion(staging.get(),0,0,0,0,texture.get(),0,&rect);
        D3D11_MAPPED_SUBRESOURCE map{};
        check_hresult(context->Map(staging.get(),0,D3D11_MAP_READ,0,&map));
        for(int j=0;j<h;++j)memcpy((BYTE*)dst+4*w*j,(BYTE*)map.pData+map.RowPitch*j,4*w);
        context->Unmap(staging.get(),0);
        return 1;
    }
};
extern "C" __declspec(dllexport) int __stdcall ReadChat(HWND hwnd,double left,double top,int width,int height,void* dst){
    static Reader reader;
    try{return reader.read(hwnd,left,top,width,height,dst);}
    catch(...){try{reader.close();}catch(...){}return -1;}
}
