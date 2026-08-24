export function SkeletonPost() {
  return (
    <div className="card" style={{ marginBottom: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
        <div className="skeleton" style={{ width: '40px', height: '40px', borderRadius: '50%' }} />
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', flex: 1 }}>
          <div className="skeleton" style={{ width: '40%', height: '14px' }} />
          <div className="skeleton" style={{ width: '25%', height: '10px' }} />
        </div>
      </div>
      <div className="skeleton" style={{ width: '100%', height: '16px', marginTop: '0.5rem' }} />
      <div className="skeleton" style={{ width: '85%', height: '16px' }} />
      <div className="skeleton" style={{ width: '60%', height: '16px' }} />
      <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.75rem' }}>
        <div className="skeleton" style={{ width: '70px', height: '28px', borderRadius: '6px' }} />
        <div className="skeleton" style={{ width: '90px', height: '28px', borderRadius: '6px' }} />
        <div className="skeleton" style={{ width: '70px', height: '28px', borderRadius: '6px' }} />
      </div>
    </div>
  );
}

export function SkeletonReel() {
  return (
    <div style={{ maxWidth: '680px', margin: '0 auto', width: '100%', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <div className="skeleton" style={{ width: '100%', aspectRatio: '16/9', borderRadius: '12px' }} />
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flex: 1 }}>
          <div className="skeleton" style={{ width: '36px', height: '36px', borderRadius: '50%' }} />
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem', width: '50%' }}>
            <div className="skeleton" style={{ width: '60%', height: '14px' }} />
            <div className="skeleton" style={{ width: '40%', height: '10px' }} />
          </div>
        </div>
        <div className="skeleton" style={{ width: '80px', height: '32px', borderRadius: '6px' }} />
      </div>
    </div>
  );
}

export function SkeletonExplanationCard() {
  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
        <div className="skeleton" style={{ width: '32px', height: '32px', borderRadius: '50%' }} />
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem', flex: 1 }}>
          <div className="skeleton" style={{ width: '50%', height: '12px' }} />
          <div className="skeleton" style={{ width: '30%', height: '10px' }} />
        </div>
      </div>
      <div className="skeleton" style={{ width: '80%', height: '16px', marginTop: '0.25rem' }} />
      <div className="skeleton" style={{ width: '100%', height: '12px' }} />
      <div className="skeleton" style={{ width: '90%', height: '12px' }} />
      <div style={{ display: 'flex', gap: '0.4rem', marginTop: '0.5rem' }}>
        <div className="skeleton" style={{ width: '50px', height: '20px', borderRadius: '999px' }} />
        <div className="skeleton" style={{ width: '60px', height: '20px', borderRadius: '999px' }} />
      </div>
      <div style={{ display: 'flex', gap: '0.4rem', marginTop: '0.5rem' }}>
        <div className="skeleton" style={{ flex: 1, height: '28px', borderRadius: '6px' }} />
        <div className="skeleton" style={{ flex: 1, height: '28px', borderRadius: '6px' }} />
      </div>
    </div>
  );
}
